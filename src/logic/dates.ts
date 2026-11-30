import type { LocalDate } from '../model/types'

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

const pad = (n: number): string => String(n).padStart(2, '0')

/**
 * The calendar day on the phone, e.g. "2026-11-30". Uses local time on
 * purpose: a 23:30 workout belongs to that evening, not to tomorrow in UTC.
 */
export function toLocalDate(when: Date = new Date()): LocalDate {
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`
}

function parse(date: LocalDate): { y: number; m: number; d: number } {
  const match = LOCAL_DATE.exec(date)
  if (!match) throw new Error(`Not a YYYY-MM-DD date: "${date}"`)
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const check = new Date(Date.UTC(y, m - 1, d))
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw new Error(`Not a real date: "${date}"`)
  }
  return { y, m, d }
}

export function isLocalDate(value: string): boolean {
  try {
    parse(value)
    return true
  } catch {
    return false
  }
}

/** Pure calendar arithmetic, immune to daylight-saving changes. */
export function addDays(date: LocalDate, days: number): LocalDate {
  const { y, m, d } = parse(date)
  const shifted = new Date(Date.UTC(y, m - 1, d + days))
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  const a = parse(from)
  const b = parse(to)
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000)
}
