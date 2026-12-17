import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { daysBetween } from '../logic/dates'
import type { LocalDate } from '../model/types'
import { formatShortDate } from './format'

export interface ChartPoint {
  date: LocalDate
  /** The plotted value (the line). */
  y: number
  /** Optional raw value shown as a dot under the line (daily weigh-ins). */
  dot?: number
  /** Highlighted with a ring (e.g. a PR). */
  marked?: boolean
}

interface LineChartProps {
  points: readonly ChartPoint[]
  /** Stroke for the line and its markers. */
  color: string
  /** Formats a value for the readout and axis labels. */
  format: (value: number) => string
  /** What the readout shows for the selected point (defaults to the line value). */
  readout?: (point: ChartPoint) => ReactNode
  /** Accessible summary of what the chart shows. */
  label: string
  height?: number
  /** Draw a marker on every point (off for dense lines; the selected point always gets one). */
  markers?: boolean
}

const PAD = { top: 12, right: 8, bottom: 22, left: 40 }

function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/**
 * A single-measure line over time. X is spaced by real dates (a two-week gap
 * looks like one). Tap or drag to read any point; the readout shows the latest
 * one otherwise. Arrow keys move the selection.
 */
export function LineChart({ points, color, format, readout, label, height = 180, markers = true }: LineChartProps) {
  const [box, width] = useWidth<HTMLDivElement>()
  const [selected, setSelected] = useState<number | null>(null)
  const last = points.length - 1
  const index = selected !== null && selected <= last ? selected : last
  const current = points[index]

  const values = points.flatMap((p) => (p.dot === undefined ? [p.y] : [p.y, p.dot]))
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  if (hi - lo < 1e-9) {
    lo -= 1
    hi += 1
  }
  const pad = (hi - lo) * 0.08
  lo -= pad
  hi += pad

  const first = points[0]?.date ?? ''
  const span = Math.max(1, points.length > 1 ? daysBetween(first, points[last]?.date ?? first) : 1)
  const innerW = Math.max(0, width - PAD.left - PAD.right)
  const innerH = height - PAD.top - PAD.bottom
  const x = (p: ChartPoint) =>
    PAD.left + (points.length > 1 ? (daysBetween(first, p.date) / span) * innerW : innerW / 2)
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * innerH

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ')
  const firstPoint = points[0]
  const lastPoint = points[last]
  const area =
    firstPoint && lastPoint && points.length > 1
      ? `${path} L${x(lastPoint).toFixed(1)},${PAD.top + innerH} L${x(firstPoint).toFixed(1)},${PAD.top + innerH} Z`
      : null
  const gradientId = `fade-${label.length}-${points.length}`
  const ticks = [hi - pad, (hi + lo) / 2, lo + pad]
  const showMarkers = markers && points.length <= 40

  function pick(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - rect.left
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(x(p) - px) < Math.abs(x(points[best] ?? p) - px)) best = i
    })
    setSelected(best)
  }

  function onKey(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'ArrowLeft') setSelected(Math.max(0, index - 1))
    else if (event.key === 'ArrowRight') setSelected(Math.min(last, index + 1))
    else return
    event.preventDefault()
  }

  if (!current) return null

  return (
    <figure>
      <figcaption className="mb-2 flex items-baseline justify-between gap-3" aria-live="polite">
        <span>{readout ? readout(current) : <span className="display text-[40px]">{format(current.y)}</span>}</span>
        <span className="label">{formatShortDate(current.date)}</span>
      </figcaption>
      <div ref={box} className="relative" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={label}
            tabIndex={0}
            onKeyDown={onKey}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              pick(e)
            }}
            onPointerMove={(e) => e.buttons > 0 && pick(e)}
            className="touch-none select-none outline-none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: color, stopOpacity: 0.22 }} />
                <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke="var(--color-iron-3)"
                  strokeWidth="1"
                  strokeDasharray="2 4"
                />
                <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--color-muted)">
                  {format(t)}
                </text>
              </g>
            ))}
            <text x={PAD.left} y={height - 4} fontSize="11" fill="var(--color-muted)">
              {formatShortDate(first)}
            </text>
            {points.length > 1 && (
              <text x={width - PAD.right} y={height - 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
                {formatShortDate(points[last]?.date ?? first)}
              </text>
            )}

            <line
              x1={x(current)}
              x2={x(current)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="var(--color-muted)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {points.map((p) =>
              p.dot === undefined ? null : (
                <circle key={`dot-${p.date}`} cx={x(p)} cy={y(p.dot)} r="3" fill="var(--color-muted)" opacity="0.7" />
              ),
            )}

            {area && <path d={area} fill={`url(#${gradientId})`} />}
            <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

            {points.map((p, i) =>
              showMarkers || i === index ? (
                <circle
                  key={`m-${p.date}-${i}`}
                  cx={x(p)}
                  cy={y(p.y)}
                  r={i === index ? 6 : 4}
                  fill={p.marked ? 'var(--color-iron)' : color}
                  stroke={p.marked ? color : 'var(--color-iron)'}
                  strokeWidth={i === index ? 3 : 2}
                />
              ) : null,
            )}
          </svg>
        )}
      </div>
    </figure>
  )
}
