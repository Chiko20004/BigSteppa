import type { LocalDate } from '../model/types'
import { addDays } from './dates'
import { weekOf } from './home'

export interface WeeklyStreak {
  /** Sessions so far this week (Monday to Sunday). */
  thisWeek: number
  hitThisWeek: boolean
  /** Weeks in a row at or above the target. This week only counts once it's hit; until then it can't break the streak. */
  weeks: number
}

/**
 * Training streak counted in weeks, not days: rest days are part of training,
 * so a daily streak would punish the right thing.
 */
export function weeklyStreak(sessionDates: readonly LocalDate[], today: LocalDate, target: number): WeeklyStreak {
  const perWeek = new Map<LocalDate, number>()
  for (const d of sessionDates) {
    const monday = weekOf(d)[0] ?? d
    perWeek.set(monday, (perWeek.get(monday) ?? 0) + 1)
  }
  const thisMonday = weekOf(today)[0] ?? today
  const thisWeek = perWeek.get(thisMonday) ?? 0
  const hitThisWeek = thisWeek >= target
  let weeks = hitThisWeek ? 1 : 0
  for (let monday = addDays(thisMonday, -7); (perWeek.get(monday) ?? 0) >= target; monday = addDays(monday, -7)) {
    weeks += 1
  }
  return { thisWeek, hitThisWeek, weeks }
}

/**
 * Days in a row a goal was met, ending today, or yesterday if today isn't met
 * yet (the day isn't over).
 */
export function dayStreak(metDates: ReadonlySet<LocalDate>, today: LocalDate): number {
  let day = metDates.has(today) ? today : addDays(today, -1)
  let count = 0
  while (metDates.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}
