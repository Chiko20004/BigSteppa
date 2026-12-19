/**
 * The Instagram story image for a session: a 1080 × 1920 PNG with the cover,
 * the tracklist and the BigSteppa wordmark. Drawn as one SVG with the fonts
 * inside it, then painted onto a canvas.
 */
import archivoUrl from '@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url'
import grenzeUrl from '@fontsource/grenze-gotisch/files/grenze-gotisch-latin-800-normal.woff2?url'
import { coverArt, titleLines, type CoverSpec } from '../logic/covers'

export interface StoryContent {
  cover: CoverSpec
  meta: string
  tracks: { name: string; best: string }[]
  date: string
}

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function base64(url: string): Promise<string> {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

let fonts: Promise<string> | null = null
const fontFaces = () =>
  (fonts ??= Promise.all([base64(grenzeUrl), base64(archivoUrl)]).then(
    ([g, a]) => `
      @font-face { font-family: 'Grenze Gotisch'; font-weight: 800; src: url(data:font/woff2;base64,${g}) format('woff2'); }
      @font-face { font-family: 'Archivo'; font-weight: 100 900; font-stretch: 62% 125%; src: url(data:font/woff2;base64,${a}) format('woff2'); }`,
  ))

export async function storySvg(c: StoryContent): Promise<string> {
  const css = await fontFaces()
  const lines = titleLines(c.cover.title)
  const titleY = 1250
  const tracksY = titleY + lines.length * 96 + 70
  const tracks = c.tracks
    .slice(0, 5)
    .map(
      (t, i) => `
      <text x="110" y="${tracksY + i * 78}" font-family="Archivo" font-weight="600" font-size="38" fill="#f2ebdd">${i + 1}. ${esc(t.name)}</text>
      <text x="970" y="${tracksY + i * 78}" text-anchor="end" font-family="Archivo" font-weight="800" font-stretch="66%" font-size="44" fill="#f2ebdd">${esc(t.best)}</text>
      <rect x="110" y="${tracksY + i * 78 + 24}" width="860" height="2" fill="#ffffff" fill-opacity=".1"/>`,
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <style>${css}</style>
    <defs><radialGradient id="glow" cx="50%" cy="22%" r="75%"><stop offset="0" stop-color="#5c0a0c"/><stop offset=".7" stop-color="#000"/></radialGradient></defs>
    <rect width="1080" height="1920" fill="url(#glow)"/>
    <svg x="110" y="160" width="860" height="860" viewBox="0 0 300 300">${coverArt(c.cover)}</svg>
    ${lines.map((l, i) => `<text x="110" y="${titleY + i * 96}" font-family="Grenze Gotisch" font-weight="800" font-size="104" fill="#f2ebdd">${esc(l)}</text>`).join('')}
    <text x="110" y="${titleY + lines.length * 96 - 30}" font-family="Archivo" font-weight="500" font-size="34" fill="#938d82">${esc(c.meta)}</text>
    ${tracks}
    <text x="110" y="1800" font-family="Grenze Gotisch" font-weight="800" font-size="84" fill="#e3171c">BigSteppa</text>
    <text x="970" y="1795" text-anchor="end" font-family="Archivo" font-weight="600" font-size="34" fill="#938d82">${esc(c.date)}</text>
  </svg>`
}

/** The story as a PNG file, ready to hand to the share sheet. */
export async function storyFile(c: StoryContent, name: string): Promise<File> {
  const svg = await storySvg(c)
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await img.decode()
  // Safari can paint an SVG before its fonts are ready: give it a moment.
  await new Promise((r) => setTimeout(r, 120))
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No canvas')
  ctx.drawImage(img, 0, 0)
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
  if (!blob) throw new Error('Could not make the image')
  return new File([blob], name, { type: 'image/png' })
}

/** Opens the share sheet with the image, or saves it where sharing files isn't possible. */
export async function shareFile(file: File): Promise<'shared' | 'saved' | 'cancelled'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'saved'
}
