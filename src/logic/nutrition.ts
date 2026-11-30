import type { DayLog, FoodLogEntry, Macros } from '../model/types'

const round1 = (n: number): number => Math.round(n * 10) / 10

/** Macros for a portion, from the per-100 g values on the label. */
export function macrosForGrams(per100g: Macros, grams: number): Macros {
  const factor = grams / 100
  return {
    kcal: Math.round(per100g.kcal * factor),
    proteinG: round1(per100g.proteinG * factor),
    carbsG: per100g.carbsG === null ? null : round1(per100g.carbsG * factor),
    fatG: per100g.fatG === null ? null : round1(per100g.fatG * factor),
  }
}

export interface DayTotals {
  kcal: number
  proteinG: number
}

/** What the dashboard shows. A day with nothing logged is all zeros. */
export function dayTotals(day: DayLog | null | undefined): DayTotals {
  const entries = day ? Object.values(day.entries) : []
  return {
    kcal: entries.reduce((sum, e) => sum + e.kcal, 0),
    proteinG: round1(entries.reduce((sum, e) => sum + e.proteinG, 0)),
  }
}

/** The day's timeline, earliest first. */
export function timeline(day: DayLog | null | undefined): FoodLogEntry[] {
  return day ? Object.values(day.entries).sort((a, b) => a.loggedAt - b.loggedAt) : []
}

/** Left to eat today; negative means over. Null when no goal is set. */
export function remaining(goal: number | null, eaten: number): number | null {
  return goal === null ? null : round1(goal - eaten)
}
