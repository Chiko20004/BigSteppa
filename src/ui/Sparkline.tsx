/** A tiny trend line: no axes, just the shape, with the latest point marked. */
export function Sparkline({ values, color, className = '' }: { values: number[]; color: string; className?: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  // Percent coordinates, inset so the line and dot never touch the edges.
  const pts = values.map((v, i) => [6 + (i / (values.length - 1)) * 88, 88 - ((v - min) / span) * 76] as const)
  const last = pts.at(-1) ?? ([0, 0] as const)
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <polyline
          points={pts.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-iron-2"
        style={{ left: `${last[0]}%`, top: `${last[1]}%`, background: color }}
      />
    </div>
  )
}
