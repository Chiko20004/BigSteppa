import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { weekOf } from '../../logic/home'
import { prLabel, type PRHit, type WorkoutStats } from '../../logic/prs'
import { formatDuration } from '../../logic/workoutEditor'
import { workoutsBetweenQuery } from '../../lib/workouts'
import type { WorkSet } from '../../model/types'
import { PrimaryButton } from '../../ui/fields'
import { formatInt, formatKg } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'

export interface WorkoutSummary {
  durationMin: number
  stats: WorkoutStats
  prs: PRHit[]
}

/** Competition bumpers: 25, 20, 15, 10 kg are all full size; the 5 kg is smaller. One per record. */
const PLATES = [
  { color: 'var(--color-plate-red)', width: 22, height: 100 },
  { color: 'var(--color-plate-blue)', width: 19, height: 100 },
  { color: 'var(--color-plate-yellow)', width: 16, height: 100 },
  { color: 'var(--color-plate-green)', width: 13, height: 100 },
  { color: 'var(--color-chalk)', width: 11, height: 72 },
] as const
const MAX_PLATES = 8

const setText = (s: WorkSet): string => (s.kg > 0 ? `${formatKg(s.kg)} × ${s.reps}` : `${s.reps} reps`)

/** One plate slides onto the bar per record: the app's single celebration. */
function Barbell({ plates }: { plates: number }) {
  const height = 120
  const mid = height / 2
  const placed = Array.from({ length: Math.min(plates, MAX_PLATES) }, (_, i) => PLATES[i % PLATES.length] ?? PLATES[0]).reduce<
    { color: string; width: number; height: number; x: number; i: number }[]
  >((acc, p, i) => {
    const prev = acc.at(-1)
    return [...acc, { ...p, x: prev ? prev.x + prev.width + 3 : 46, i }]
  }, [])
  const end = placed.at(-1)
  const x = end ? end.x + end.width : 46
  const width = Math.max(x + 40, 220)
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[120px] w-full max-w-[320px]" aria-hidden="true">
      <defs>
        <linearGradient id="bar-steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9dde1" />
          <stop offset="0.5" stopColor="#8f959c" />
          <stop offset="1" stopColor="#5b6168" />
        </linearGradient>
        <linearGradient id="plate-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <rect x="0" y={mid - 4} width={width} height="8" rx="2" fill="url(#bar-steel)" />
      <rect x="30" y={mid - 22} width="10" height="44" rx="2" fill="url(#bar-steel)" />
      {placed.map((p) => (
        <g key={p.i} className="animate-plate-on" style={{ animationDelay: `${150 + p.i * 140}ms` }}>
          <rect x={p.x} y={mid - p.height / 2} width={p.width} height={p.height} rx="4" fill={p.color} />
          <rect x={p.x} y={mid - p.height / 2} width={p.width} height={p.height} rx="4" fill="url(#plate-shade)" />
        </g>
      ))}
    </svg>
  )
}

export function WorkoutSummarySheet({ summary, onClose }: { summary: WorkoutSummary; onClose: () => void }) {
  const { uid, today, settings, exercisesById } = useAppData()
  const week = weekOf(today)
  const from = week[0] ?? today
  const to = week[6] ?? today
  const thisWeek = dataOr(
    useLiveQuery(`week/${uid}/${from}`, () => workoutsBetweenQuery(uid, from, to)),
    [],
  ).length
  const target = settings.weeklyTarget
  const prs = summary.prs

  return (
    <Sheet title="Workout done" onClose={onClose} footer={<PrimaryButton onClick={onClose}>Done</PrimaryButton>}>
      <dl className="grid grid-cols-3 divide-x divide-iron-3 pt-2">
        {[
          { label: 'Time', value: formatDuration(summary.durationMin) },
          { label: 'Sets', value: String(summary.stats.sets) },
          { label: 'Volume kg', value: formatInt(summary.stats.volumeKg) },
        ].map((s, i) => (
          <div key={s.label} className={`animate-rise ${i === 0 ? 'pr-3' : 'px-3'}`} style={{ animationDelay: `${i * 80}ms` }}>
            <dt className="label">{s.label}</dt>
            <dd className="display mt-2 text-[40px] whitespace-nowrap">{s.value}</dd>
          </div>
        ))}
      </dl>

      <p className={`mt-5 text-[15px] ${thisWeek >= target ? 'font-semibold text-plate-green' : 'text-muted'}`}>
        {thisWeek >= target
          ? `Session ${thisWeek} this week. Weekly target of ${target} hit.`
          : `Session ${thisWeek} of ${target} this week.`}
      </p>

      {prs.length > 0 ? (
        <section aria-label="New records" className="mt-8">
          <Barbell plates={prs.length} />
          <p className="display mt-4 text-[40px]">{prs.length === 1 ? 'New record' : `${prs.length} new records`}</p>
          <ul className="mt-4 flex flex-col gap-2">
            {prs.map((h, i) => (
              <li
                key={h.exerciseId}
                className="animate-plate-on flex items-center gap-3 rounded-3xl bg-iron-2 py-3 pr-4 pl-3"
                style={{ animationDelay: `${300 + i * 140}ms` }}
              >
                <span className="numeral flex size-10 shrink-0 items-center justify-center rounded-full bg-plate-green text-[15px] text-iron">
                  PR
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{exercisesById.get(h.exerciseId)?.name ?? 'Exercise'}</span>
                  <span className="block text-[13.5px] text-plate-green">{prLabel(h.kinds)}</span>
                </span>
                <span className="display shrink-0 text-[30px]">{setText(h.set)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-8 text-[17px] text-muted">No new records this time. Every logged session moves the line.</p>
      )}
    </Sheet>
  )
}
