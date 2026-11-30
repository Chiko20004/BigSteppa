import { deleteField, query, setDoc, updateDoc, where, type Query } from 'firebase/firestore'
import type { DayLog, FoodLogEntry, LocalDate } from '../model/types'
import { dayRef, daysCol } from './refs'
import { fireAndForget } from './sync'

/**
 * Adds or replaces one entry in that day's log. Only this entry's field is
 * written, so it merges with any other entry added offline on the same day.
 */
export function logFood(uid: string, date: LocalDate, entry: FoodLogEntry): void {
  fireAndForget(
    setDoc(
      dayRef(uid, date),
      { date, entries: { [entry.id]: entry }, updatedAt: Date.now() },
      { merge: true },
    ),
    `log food "${entry.name}"`,
  )
}

export function removeFood(uid: string, date: LocalDate, entryId: string): void {
  fireAndForget(
    updateDoc(dayRef(uid, date), {
      [`entries.${entryId}`]: deleteField(),
      updatedAt: Date.now(),
    }),
    'remove food entry',
  )
}

/** Food logs from `from` onwards (one document per day). */
export const daysSinceQuery = (uid: string, from: LocalDate): Query<DayLog> =>
  query(daysCol(uid), where('date', '>=', from))
