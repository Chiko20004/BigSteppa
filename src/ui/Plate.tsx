import { formatInt } from './format'

const RADIUS = 43
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const COLOR = {
  red: 'var(--color-plate-red)',
  blue: 'var(--color-plate-blue)',
} as const

interface PlateProps {
  label: string
  unit: string
  value: number
  goal: number | null
  color: keyof typeof COLOR
}

/**
 * Daily progress drawn as a bumper plate: the colored band fills as you eat
 * toward the goal. Over the goal, the band stays full and the caption says by
 * how much.
 */
export function Plate({ label, unit, value, goal, color }: PlateProps) {
  const fraction = goal ? Math.min(value / goal, 1) : 0
  const left = goal === null ? null : Math.round(goal - value)
  const caption =
    left === null ? label : left >= 0 ? `${formatInt(left)} ${unit} left` : `${formatInt(-left)} ${unit} over`
  const spoken =
    goal === null
      ? `${label}: ${formatInt(value)} ${unit}, no goal set`
      : `${label}: ${formatInt(value)} of ${formatInt(goal)} ${unit}, ${caption}`

  return (
    <figure className="flex flex-col items-center gap-2" aria-label={spoken} role="img">
      <div className="relative aspect-square w-full max-w-[136px]">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="var(--color-iron-2)" strokeWidth="12" />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke={COLOR[color]}
            strokeWidth="12"
            strokeDasharray={`${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            className="transition-[stroke-dasharray] duration-700 ease-out"
          />
          {/* The steel hub of the plate. */}
          <circle cx="50" cy="50" r="34.5" fill="none" stroke="var(--color-iron-3)" strokeWidth="0.75" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="numeral text-[31px]">{formatInt(value)}</span>
          <span className="mt-1 text-[12px] text-muted">
            {goal === null ? unit : `of ${formatInt(goal)} ${unit}`}
          </span>
        </div>
      </div>
      <figcaption
        className={`text-[14px] ${left !== null && left < 0 ? 'text-plate-yellow' : 'text-muted'}`}
        aria-hidden="true"
      >
        {caption}
      </figcaption>
    </figure>
  )
}
