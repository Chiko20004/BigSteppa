import { setDoc } from 'firebase/firestore'
import type { UserSettings } from '../model/types'
import { settingsRef } from './refs'
import { fireAndForget } from './sync'

type EditableSettings = Pick<
  UserSettings,
  | 'body'
  | 'manualCalorieGoal'
  | 'manualProteinGoalG'
  | 'trackedExerciseIds'
  | 'activeWorkoutId'
  | 'restSeconds'
  | 'weeklyTarget'
>

/** Changes only the fields given; everything else in settings is kept. */
export function updateSettings(uid: string, changes: Partial<EditableSettings>): void {
  fireAndForget(
    setDoc(settingsRef(uid), { ...changes, updatedAt: Date.now() }, { merge: true }),
    'update settings',
  )
}
