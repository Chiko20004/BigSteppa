import { useEffect, useId, useState, type ReactNode } from 'react'
import { useCountUp } from '../hooks/useCountUp'
import { formatInt } from './format'

const COLOR = {
  red: 'var(--color-plate-red)',
  blue: 'var(--color-plate-blue)',
} as const

/** The colored rubber band, in a 200-unit plate. */
const BAND_R = 76
const BAND_W = 36
const CIRCUMFERENCE = 2 * Math.PI * BAND_R
/** Molded ridges on the rubber, like a real bumper plate. */
const RIDGES = [62, 70, 82, 90]
/** Bolts around the steel hub, above and below the number (degrees, 0 = right). */
const BOLTS = [-125, -90, -55, 55, 90, 125].map((d) => (d * Math.PI) / 180)

interface PlateFaceProps {
  color: string
  /** How much of the band is colored, 0 to 1. */
  fraction: number
  /** Molded into the rubber, like "25 KG" on a real plate. */
  marking: string
  /** What's stamped on the steel hub. */
  children?: ReactNode
  className?: string
}

/** A competition bumper plate seen face-on: rubber, colored band, steel hub. */
export function PlateFace({ color, fraction, marking, children, className = '' }: PlateFaceProps) {
  const id = useId()
  return (
    <div className={`relative aspect-square drop-shadow-[0_14px_18px_rgb(0_0_0/0.55)] ${className}`}>
      <svg viewBox="0 0 200 200" className="size-full" aria-hidden="true">
        <defs>
          <radialGradient id={`${id}-rubber`} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#24272b" />
            <stop offset="80%" stopColor="#17191c" />
            <stop offset="100%" stopColor="#0c0d0f" />
          </radialGradient>
          <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="45%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
          </linearGradient>
          <path id={`${id}-arc`} d="M 31 100 A 69 69 0 0 1 169 100" />
        </defs>

        {/* Rubber body with a raised lip. */}
        <circle cx="100" cy="100" r="98" fill={`url(#${id}-rubber)`} />
        <circle cx="100" cy="100" r="96.5" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1.5" />

        {/* The colored band, starting at the top and filling clockwise. */}
        <circle
          cx="100"
          cy="100"
          r={BAND_R}
          fill="none"
          stroke={color}
          strokeWidth={BAND_W}
          strokeDasharray={`${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          transform="rotate(-90 100 100)"
          className="transition-[stroke-dasharray] duration-[1100ms] ease-[var(--ease-out-soft)]"
        />
        {/* Light from above across the whole face. */}
        <circle cx="100" cy="100" r="94" fill={`url(#${id}-sheen)`} opacity="0.55" />
        {RIDGES.map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="0.8" />
        ))}

        <text fill="#fff" fillOpacity="0.32" fontSize="10.5" fontWeight="700" letterSpacing="2.4" style={{ fontStretch: '125%' }}>
          <textPath href={`#${id}-arc`} startOffset="50%" textAnchor="middle">
            {marking.toUpperCase()}
          </textPath>
        </text>
      </svg>

      {/* Steel hub. */}
      <div
        className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full text-iron"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgb(255 255 255 / 0.55), transparent 60%), conic-gradient(from 200deg, #c9cdd2, #8f959c, #d9dde1, #9aa0a6, #c4c8cd, #868c93, #d4d8dc, #9ba1a8, #c9cdd2)',
          boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.6), inset 0 -2px 4px rgb(0 0 0 / 0.35), 0 2px 6px rgb(0 0 0 / 0.5)',
        }}
      >
        {BOLTS.map((a) => (
          <span
            key={a}
            aria-hidden="true"
            className="absolute size-[5%] rounded-full bg-[#6d737a] shadow-[inset_0_1px_0_rgb(255_255_255/0.5)]"
            style={{ left: `${50 + 44 * Math.cos(a) - 2.5}%`, top: `${50 + 44 * Math.sin(a) - 2.5}%` }}
          />
        ))}
        {children}
      </div>
    </div>
  )
}

interface PlateProps {
  label: string
  unit: string
  value: number
  goal: number | null
  color: keyof typeof COLOR
}

/**
 * Daily progress drawn as a bumper plate: the colored rubber fills around the
 * steel hub as you eat toward the goal. Over the goal, it stays full and the
 * caption says by how much.
 */
export function Plate({ label, unit, value, goal, color }: PlateProps) {
  const fraction = goal ? Math.min(value / goal, 1) : 0
  const left = goal === null ? null : Math.round(goal - value)
  const over = left !== null && left < 0
  const shown = useCountUp(value)
  // The band sweeps in from empty after the plate rolls on.
  const [swept, setSwept] = useState(0)
  useEffect(() => {
    const t = window.setTimeout(() => setSwept(fraction), 120)
    return () => window.clearTimeout(t)
  }, [fraction])

  const spoken =
    goal === null || left === null
      ? `${label}: ${formatInt(value)} ${unit}, no goal set`
      : `${label}: ${formatInt(value)} of ${formatInt(goal)} ${unit}, ${
          over ? `${formatInt(-left)} ${unit} over` : `${formatInt(left)} ${unit} left`
        }`

  return (
    <figure className="flex flex-col items-center" aria-label={spoken} role="img">
      <PlateFace color={COLOR[color]} fraction={swept} marking={label} className="animate-plate-load w-full">
        <span className="display text-[clamp(30px,10.5vw,44px)] [text-shadow:0_1px_0_rgb(255_255_255/0.45)]">
          {formatInt(Math.round(shown))}
        </span>
        <span className="mt-1 text-[11.5px] font-semibold text-[#3d4249]">
          {goal === null ? unit : `of ${formatInt(goal)} ${unit}`}
        </span>
      </PlateFace>
      <figcaption aria-hidden="true" className="mt-3 flex items-baseline gap-1.5">
        {left === null ? (
          <span className="text-[14px] text-muted">No goal yet</span>
        ) : (
          <>
            <span className={`numeral text-[22px] ${over ? 'text-plate-yellow' : ''}`}>{formatInt(Math.abs(left))}</span>
            <span className={`text-[14px] ${over ? 'text-plate-yellow' : 'text-muted'}`}>
              {unit} {over ? 'over' : 'left'}
            </span>
          </>
        )}
      </figcaption>
    </figure>
  )
}
