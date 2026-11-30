import { createContext, useContext } from 'react'
import type { Exercise, LocalDate, UserSettings, WeighIn } from '../model/types'

/** What almost every screen needs. Loaded once after sign-in and kept live. */
export interface AppData {
  uid: string
  today: LocalDate
  settings: UserSettings
  exercises: Exercise[]
  exercisesById: ReadonlyMap<string, Exercise>
  latestWeighIn: WeighIn | null
}

export const AppDataContext = createContext<AppData | null>(null)

export function useAppData(): AppData {
  const data = useContext(AppDataContext)
  if (!data) throw new Error('useAppData must be used inside <AppDataProvider>')
  return data
}
