import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { foodsCol } from '../../lib/refs'
import type { Food } from '../../model/types'

/** Your saved foods, live. Read from the phone's cache, so search works offline. */
export function useFoodLibrary(): { foods: Food[]; loading: boolean } {
  const { uid } = useAppData()
  const live = useLiveQuery(`foods/${uid}`, () => foodsCol(uid))
  return { foods: dataOr(live, []), loading: live.status === 'loading' }
}
