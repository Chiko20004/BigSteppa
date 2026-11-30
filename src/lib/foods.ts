import { doc, setDoc } from 'firebase/firestore'
import { barcodeFoodId, type FoodCandidate } from '../logic/food'
import type { Food } from '../model/types'
import { foodsCol } from './refs'
import { fireAndForget } from './sync'

/**
 * Saves a food to your library (or refreshes it) and returns its id. Called
 * every time you log it, so "recent foods" stays in the order you use them.
 * Foods with a barcode always get the same id, so they're never duplicated.
 */
export function saveToLibrary(uid: string, c: FoodCandidate): string {
  const id = c.libraryId ?? (c.barcode ? barcodeFoodId(c.barcode) : doc(foodsCol(uid)).id)
  const food: Food = {
    id,
    name: c.name,
    brand: c.brand,
    barcode: c.barcode,
    per100g: c.per100g,
    servingG: c.servingG,
    source: c.barcode ? 'barcode' : 'manual',
    updatedAt: Date.now(),
  }
  fireAndForget(setDoc(doc(foodsCol(uid), id), food), `save food "${c.name}"`)
  return id
}

export const newEntryId = (uid: string): string => doc(foodsCol(uid)).id
