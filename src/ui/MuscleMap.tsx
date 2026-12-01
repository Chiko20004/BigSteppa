import { memo } from 'react'
import { BODY, VIEW_BOX, type BodyPath, type BodyRegion, type BodyView } from '../data/bodyMap'
import { describeMuscles, type MuscleTargets } from '../data/exerciseMuscles'
import { bestView, closeUp, highlights, pathsInside, type Emphasis } from '../logic/muscles'

const FILL: Record<Emphasis | 'none', string> = {
  primary: 'var(--color-plate-red)',
  secondary: 'color-mix(in srgb, var(--color-plate-red) 38%, var(--color-iron-2))',
  none: 'var(--color-iron-2)',
}

/** Line-drawing style: every area outlined, worked muscles filled. Strokes stay thin at any size. */
function Paths({
  paths,
  lit,
  stroke,
}: {
  paths: readonly BodyPath[]
  lit: ReadonlyMap<BodyRegion, Emphasis>
  stroke: number
}) {
  return (
    <>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={FILL[lit.get(p.region) ?? 'none']}
          stroke="var(--color-muted)"
          strokeOpacity={0.55}
          strokeWidth={stroke}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  )
}

/** A small square close-up on the main muscles, for lists. Decorative: the name sits next to it. */
export const MuscleThumb = memo(function MuscleThumb({ targets, size = 44 }: { targets: MuscleTargets; size?: number }) {
  const view = bestView(targets)
  const lit = highlights(targets, view)
  const primary = new Set([...lit].filter(([, e]) => e === 'primary').map(([r]) => r))
  const crop = closeUp(BODY[view], primary, VIEW_BOX[view])
  return (
    <svg
      viewBox={crop.join(' ')}
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 rounded-lg bg-iron"
    >
      <Paths paths={pathsInside(BODY[view], crop)} lit={lit} stroke={0.6} />
    </svg>
  )
})

/** Front and back figures side by side, with a key. */
export function MuscleFigure({ targets, height = 220 }: { targets: MuscleTargets; height?: number }) {
  const description = describeMuscles(targets)
  const views: BodyView[] = ['front', 'back']
  return (
    <figure>
      <div className="flex justify-center gap-2" role="img" aria-label={description}>
        {views.map((view) => {
          const [x, y, w, h] = VIEW_BOX[view]
          // Trim the empty margins around each figure.
          const bw = w - 80
          const bh = h - 90
          return (
            <svg
              key={view}
              viewBox={`${x + 40} ${y + 80} ${bw} ${bh}`}
              height={height}
              width={(height * bw) / bh}
              aria-hidden="true"
            >
              <Paths paths={BODY[view]} lit={highlights(targets, view)} stroke={0.8} />
            </svg>
          )
        })}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm" style={{ background: FILL.primary }} aria-hidden="true" /> Main
        </span>
        {targets.secondary.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: FILL.secondary }} aria-hidden="true" /> Also works
          </span>
        )}
      </figcaption>
      <p className="mt-2 text-center text-[15px] first-letter:uppercase">{description}</p>
    </figure>
  )
}
