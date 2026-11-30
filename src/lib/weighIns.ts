import { deleteDoc, limit, orderBy, query, setDoc, where, type Query } from 'firebase/firestore'
import type { LocalDate, WeighIn } from '../model/types'
import { weighInRef, weighInsCol } from './refs'
import { fireAndForget } from './sync'

/** One weigh-in per day: logging again the same day replaces it. */
export function logWeighIn(uid: string, date: LocalDate, kg: number): void {
  const weighIn: WeighIn = { date, kg, loggedAt: Date.now() }
  fireAndForget(setDoc(weighInRef(uid, date), weighIn), 'log weigh-in')
}

export const latestWeighInQuery = (uid: string): Query<WeighIn> =>
  query(weighInsCol(uid), orderBy('date', 'desc'), limit(1))

export function deleteWeighIn(uid: string, date: LocalDate): void {
  fireAndForget(deleteDoc(weighInRef(uid, date)), 'delete weigh-in')
}

/** Weigh-ins from `from` onwards, oldest first. */
export const weighInsSinceQuery = (uid: string, from: LocalDate): Query<WeighIn> =>
  query(weighInsCol(uid), where('date', '>=', from), orderBy('date'))
