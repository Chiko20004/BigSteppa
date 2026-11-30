import { getDoc, writeBatch } from 'firebase/firestore'
import { BUILT_IN_EXERCISES_VERSION, builtInsToSeed } from '../data/builtInExercises'
import type { UserSettings } from '../model/types'
import { db } from './firebase'
import { exerciseRef, settingsRef } from './refs'
import { fireAndForget } from './sync'

/**
 * Runs after sign-in. On a new account it creates your settings and copies the
 * built-in exercise list. After an app update with new built-ins, it copies
 * only the new ones. Otherwise it does nothing (one cached read).
 */
export async function ensureUserSetup(uid: string): Promise<void> {
  const snap = await getDoc(settingsRef(uid))
  const current = snap.exists() ? snap.data() : null
  const seededVersion = current?.seededExercisesVersion ?? 0
  if (current && seededVersion >= BUILT_IN_EXERCISES_VERSION) return

  const now = Date.now()
  const batch = writeBatch(db)
  for (const exercise of builtInsToSeed(seededVersion, now)) {
    batch.set(exerciseRef(uid, exercise.id), exercise)
  }
  const settings: UserSettings = current
    ? { ...current, seededExercisesVersion: BUILT_IN_EXERCISES_VERSION, updatedAt: now }
    : {
        calorieGoal: null,
        proteinGoalG: null,
        trackedExerciseIds: [],
        seededExercisesVersion: BUILT_IN_EXERCISES_VERSION,
        updatedAt: now,
      }
  batch.set(settingsRef(uid), settings)
  fireAndForget(batch.commit(), 'first-time setup')
}
