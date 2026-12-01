import type { BodyPath, BodyRegion, BodyView } from '../data/bodyMap'
import { MUSCLE_BEST_VIEW, MUSCLE_REGIONS, type MuscleTargets } from '../data/exerciseMuscles'

export type Emphasis = 'primary' | 'secondary'

/** Which areas to fill on one side of the figure. Primary wins when a muscle is both. */
export function highlights(targets: MuscleTargets, view: BodyView): Map<BodyRegion, Emphasis> {
  const map = new Map<BodyRegion, Emphasis>()
  for (const m of targets.secondary) for (const r of MUSCLE_REGIONS[m][view]) map.set(r, 'secondary')
  for (const m of targets.primary) for (const r of MUSCLE_REGIONS[m][view]) map.set(r, 'primary')
  return map
}

/** The side that shows the main muscle best: the first primary muscle decides. */
export function bestView(targets: MuscleTargets): BodyView {
  const first = targets.primary[0]
  return first ? MUSCLE_BEST_VIEW[first] : 'front'
}

type Box = readonly [number, number, number, number]

function union(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null
  const x1 = Math.min(...boxes.map((b) => b[0]))
  const y1 = Math.min(...boxes.map((b) => b[1]))
  const x2 = Math.max(...boxes.map((b) => b[0] + b[2]))
  const y2 = Math.max(...boxes.map((b) => b[1] + b[3]))
  return [x1, y1, x2 - x1, y2 - y1]
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * A square close-up around the main muscles for small thumbnails, kept inside
 * the figure so it never shows empty space past the edge.
 */
export function closeUp(
  paths: readonly BodyPath[],
  regions: ReadonlySet<BodyRegion>,
  figure: Box,
  { zoom = 1.35, min = 420 } = {},
): Box {
  const focus = union(paths.filter((p) => regions.has(p.region)).map((p) => p.box))
  if (!focus) return figure
  const side = clamp(Math.max(focus[2], focus[3]) * zoom, min, figure[2])
  const cx = focus[0] + focus[2] / 2
  const cy = focus[1] + focus[3] / 2
  const x = clamp(cx - side / 2, figure[0], figure[0] + figure[2] - side)
  const y = clamp(cy - side / 2, figure[1], figure[1] + figure[3] - side)
  return [Math.round(x), Math.round(y), Math.round(side), Math.round(side)]
}

/** Only the paths that show inside a crop (keeps long lists light). */
export function pathsInside(paths: readonly BodyPath[], crop: Box): BodyPath[] {
  return paths.filter(
    ({ box: b }) => b[0] < crop[0] + crop[2] && b[0] + b[2] > crop[0] && b[1] < crop[1] + crop[3] && b[1] + b[3] > crop[1],
  )
}
