import { limit, orderBy, query, setDoc, type Query } from 'firebase/firestore'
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
