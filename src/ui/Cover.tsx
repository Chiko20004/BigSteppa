import { memo, type CSSProperties } from 'react'
import { HOME_GYM } from '../app/config'
import { coverArt, type CoverSpec } from '../logic/covers'

// Film grain for every cover, drawn once on a small canvas.
if (typeof document !== 'undefined') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 160
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const img = ctx.createImageData(160, 160)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    document.documentElement.style.setProperty('--grain', `url(${canvas.toDataURL()})`)
  }
}

/** A session's album cover. The art is SVG drawn from the session; text in it is escaped. */
export const Cover = memo(
  function Cover({ spec, className = '' }: { spec: CoverSpec; className?: string }) {
    return (
      <div className={`cover ${className}`}>
        <svg viewBox="0 0 300 300" role="img" aria-label={`${spec.title}, Vol. ${spec.vol}`} dangerouslySetInnerHTML={{ __html: coverArt(spec) }} />
      </div>
    )
  },
  // Covers are rebuilt from scratch on every render: compare what's on them, not the object.
  (a, b) =>
    a.className === b.className &&
    a.spec.kind === b.spec.kind &&
    a.spec.title === b.spec.title &&
    a.spec.vol === b.spec.vol &&
    a.spec.km === b.spec.km &&
    a.spec.big === b.spec.big,
)

/** A vinyl record with Onair's red label. */
export function Vinyl({ spinning = false, className = '', style }: { spinning?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <div className={`vinyl ${className}`} style={style} aria-hidden="true">
      <div className={`absolute inset-0 rounded-full ${spinning ? 'animate-spin-record' : ''}`}>
        <div className="vinyl-label">
          <span className="goth -translate-y-[34%] text-[clamp(9px,2.6vw,13px)] text-chalk">{HOME_GYM}</span>
        </div>
      </div>
    </div>
  )
}
