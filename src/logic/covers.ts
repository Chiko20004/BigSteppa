/**
 * Album covers for sessions, drawn as SVG. Each kind of day has its own
 * style, and the session's volume number shifts the details so no two covers
 * are the same. Text is escaped: exercise and sport names can be your own.
 */
import type { CoverKind } from './music'

export interface CoverSpec {
  kind: CoverKind | 'today'
  title: string
  vol: number
  /** Sport distance, drawn big on the cover. */
  km?: number | null
  /** Today's cover: the day of the month, huge. */
  big?: string
}

const RED = '#e3171c'
const BLACK = '#000'
const CREAM = '#f2ebdd'

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Small seeded random numbers, so a session's cover never changes. */
function seeded(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Splits a title over two lines when it has more than one word. */
export function titleLines(title: string): string[] {
  const words = title.split(' ').filter(Boolean)
  if (words.length < 2) return [title]
  const mid = Math.ceil(words.length / 2)
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
}

const credit = (ink: string, vol: number) => `
  <text x="18" y="26" font-family="Archivo, sans-serif" font-weight="700" font-size="11" fill="${ink}">BigSteppa</text>
  <text x="282" y="26" text-anchor="end" font-family="Archivo, sans-serif" font-weight="600" font-size="11" fill="${ink}" opacity=".8">Vol. ${vol}</text>`

const title = (t: string, ink: string, size = 40, y = 268) => {
  const lines = titleLines(t)
  return lines
    .map(
      (l, i) =>
        `<text x="18" y="${(y - (lines.length - 1 - i) * size * 0.86).toFixed(1)}" font-family="'Grenze Gotisch', serif" font-weight="800" font-size="${size}" fill="${ink}">${esc(l)}</text>`,
    )
    .join('')
}

type Draw = (c: CoverSpec, r: () => number) => string

const STYLES: Record<CoverSpec['kind'], Draw> = {
  // Black sleeve with a red record for a sun.
  push(c, r) {
    const cx = 180 + r() * 40
    const cy = 112 + r() * 24
    const rad = 92 + r() * 14
    const rings = [0.78, 0.56, 0.34]
      .map((k) => `<circle cx="${cx}" cy="${cy}" r="${rad * k}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`)
      .join('')
    return `<rect width="300" height="300" fill="${BLACK}"/><circle cx="${cx}" cy="${cy}" r="${rad}" fill="${RED}"/>${rings}
      <circle cx="${cx}" cy="${cy}" r="5" fill="#000"/>${credit(CREAM, c.vol)}${title(c.title, CREAM)}`
  },
  // Red sleeve with a wall of type.
  pull(c, r) {
    const word = esc((c.title.split(' ')[0] ?? '').toUpperCase())
    const shift = Math.floor(r() * 60)
    const rows = Array.from({ length: 6 }, (_, i) => {
      const outline = i % 2 === 1
      return `<text x="${-shift - i * 23}" y="${66 + i * 38}" font-family="Archivo, sans-serif" font-weight="900" font-stretch="62%" font-size="46" letter-spacing="-1"
        fill="${outline ? 'none' : BLACK}" stroke="${outline ? BLACK : 'none'}" stroke-width="1.2">${word} ${word} ${word} ${word}</text>`
    }).join('')
    return `<rect width="300" height="300" fill="${RED}"/><g opacity=".92">${rows}</g>
      <rect x="0" y="222" width="300" height="78" fill="${RED}"/>${credit(CREAM, c.vol)}${title(c.title, CREAM, 36, 282)}`
  },
  // Cream sleeve with a halftone sweep.
  legs(c, r) {
    const ox = r() * 0.4
    const dots: string[] = []
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < 14; x++) {
        const t = (x / 13) * (0.6 + ox) + (y / 13) * 0.7
        const rad = Math.max(0, Math.min(1, t - 0.35)) * 11
        if (rad > 0.4) dots.push(`<circle cx="${(12 + x * 21.3).toFixed(1)}" cy="${36 + y * 15}" r="${rad.toFixed(2)}" fill="${BLACK}"/>`)
      }
    return `<rect width="300" height="300" fill="${CREAM}"/>${dots.join('')}
      <rect x="0" y="0" width="300" height="38" fill="${CREAM}"/>${credit(BLACK, c.vol)}
      <rect x="0" y="214" width="300" height="86" fill="${CREAM}" opacity=".85"/>${title(c.title, RED, 38, 280)}`
  },
  // Black sleeve with red speed lines.
  sport(c, r) {
    const bars = Array.from({ length: 9 }, (_, i) => {
      const h = 3 + r() * 14
      const x = 90 + r() * 120
      return `<rect x="${x.toFixed(1)}" y="${54 + i * 19}" width="${(300 - x).toFixed(1)}" height="${h.toFixed(1)}" fill="${RED}"/>`
    }).join('')
    const km = c.km
      ? `<text x="282" y="210" text-anchor="end" font-family="Archivo, sans-serif" font-weight="900" font-stretch="62%" font-size="58" fill="${CREAM}">${esc(String(c.km))} km</text>`
      : ''
    return `<rect width="300" height="300" fill="${BLACK}"/>${bars}${credit(CREAM, c.vol)}${km}${title(c.title, CREAM, 40)}`
  },
  // Today: red sleeve with the date huge.
  today(c) {
    return `<rect width="300" height="300" fill="${RED}"/>
      <text x="-14" y="262" font-family="Archivo, sans-serif" font-weight="900" font-stretch="62%" font-size="300" letter-spacing="-12" fill="${BLACK}">${esc(c.big ?? '')}</text>
      ${credit(BLACK, c.vol)}
      <text x="282" y="282" text-anchor="end" font-family="'Grenze Gotisch', serif" font-weight="800" font-size="40" fill="${CREAM}">${esc(c.title)}</text>`
  },
}

/** The inside of a 300 × 300 cover, without the <svg> element. */
export const coverArt = (c: CoverSpec): string => STYLES[c.kind](c, seeded(c.vol * 7919 + 13))
