import { doc, getDocs, limit, orderBy, query, setDoc, where } from 'firebase/firestore'
import { exerciseIdsOf } from '../logic/progression'
import type { GymWorkout, Workout } from '../model/types'
import { workoutRef, workoutsCol } from './refs'
import { fireAndForget } from './sync'

/** A fresh id generated on the phone, so a workout can be created offline. */
export function newWorkoutId(uid: string): string {
  return doc(workoutsCol(uid)).id
}

/** Saves the whole workout. `exerciseIds` is always rebuilt from the entries so it can't drift. */
export function saveWorkout(uid: string, workout: Workout): void {
  const updatedAt = Date.now()
  const toSave: Workout =
    workout.type === 'gym'
      ? { ...workout, exerciseIds: exerciseIdsOf(workout.entries), updatedAt }
      : { ...workout, updatedAt }
  fireAndForget(setDoc(workoutRef(uid, workout.id), toSave), 'save workout')
}

/**
 * Every gym session containing an exercise, newest first. Reads one document
 * per matching session, never your whole history.
 */
export async function workoutsWithExercise(
  uid: string,
  exerciseId: string,
  max = 200,
): Promise<GymWorkout[]> {
  const snap = await getDocs(
    query(
      workoutsCol(uid),
      where('exerciseIds', 'array-contains', exerciseId),
      orderBy('date', 'desc'),
      limit(max),
    ),
  )
  return snap.docs.map((d) => d.data()).filter((w): w is GymWorkout => w.type === 'gym')
}
