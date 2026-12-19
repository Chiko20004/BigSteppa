import type { WorkSet } from '../model/types'
const whole = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })
const twoDecimals = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })

/** 1830 → "1,830" */
export const formatInt = (n: number): string => whole.format(n)

/** 82.5 → "82.5", 85 → "85" */
export const formatKg = (n: number): string => oneDecimal.format(n)

/** Signed change: "+2.5", "−1" (true minus sign). */
export const formatDelta = (n: number): string =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}${oneDecimal.format(Math.abs(n))}`

const longDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** "2026-11-30" → "Monday 30 November" */
export function formatLongDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return longDate.format(new Date(y, m - 1, d))
}

const shortDate = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** "2026-11-23" → "Mon 23 Nov" */
export function formatShortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return shortDate.format(new Date(y, m - 1, d))
}

/** "92.5 × 6", or "12 reps" with no added weight. */
/** A load on the bar, keeping small plates: 81.25, 92.5, 100. */
export const formatLoad = (n: number): string => twoDecimals.format(n)

export const setText = (s: WorkSet): string => (s.kg > 0 ? `${formatLoad(s.kg)} × ${s.reps}` : `${s.reps} reps`)
