import {
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
  type Query,
} from 'firebase/firestore'
import { exerciseIdsOf } from '../logic/progression'
import { minutesSince, withoutEmpty } from '../logic/workoutEditor'
import type { GymWorkout, LocalDate, Workout } from '../model/types'
import { db } from './firebase'
import { settingsRef, workoutRef, workoutsCol } from './refs'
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

/** Creates an empty gym session for today and marks it as the one in progress. */
export function startGymWorkout(uid: string, date: LocalDate): GymWorkout {
  const now = Date.now()
  const workout: GymWorkout = {
    id: newWorkoutId(uid),
    type: 'gym',
    date,
    startedAt: now,
    durationMin: null,
    notes: null,
    updatedAt: now,
    exerciseIds: [],
    entries: [],
  }
  const batch = writeBatch(db)
  batch.set(workoutRef(uid, workout.id), workout)
  batch.set(settingsRef(uid), { activeWorkoutId: workout.id, updatedAt: now }, { merge: true })
  fireAndForget(batch.commit(), 'start workout')
  return workout
}

/**
 * Ends the session in progress: empty rows are dropped and the duration is
 * recorded. A session with nothing logged is deleted instead of kept.
 */
export function finishGymWorkout(uid: string, workout: GymWorkout): void {
  const now = Date.now()
  const entries = withoutEmpty(workout.entries)
  const batch = writeBatch(db)
  if (entries.length === 0) {
    batch.delete(workoutRef(uid, workout.id))
  } else {
    batch.set(workoutRef(uid, workout.id), {
      ...workout,
      entries,
      exerciseIds: exerciseIdsOf(entries),
      durationMin: workout.durationMin ?? minutesSince(workout.startedAt, now),
      updatedAt: now,
    })
  }
  batch.set(settingsRef(uid), { activeWorkoutId: null, updatedAt: now }, { merge: true })
  fireAndForget(batch.commit(), 'finish workout')
}

/** Permanently deletes a session; also clears it if it was the one in progress. */
export function deleteWorkout(uid: string, workoutId: string, wasActive: boolean): void {
  if (!wasActive) {
    fireAndForget(deleteDoc(workoutRef(uid, workoutId)), 'delete workout')
    return
  }
  const batch = writeBatch(db)
  batch.delete(workoutRef(uid, workoutId))
  batch.set(settingsRef(uid), { activeWorkoutId: null, updatedAt: Date.now() }, { merge: true })
  fireAndForget(batch.commit(), 'discard workout')
}

/**
 * Sessions containing an exercise, newest first. Reads one document per
 * matching session, never your whole history. Needs the composite index in
 * firestore.indexes.json (exerciseIds + date).
 */
export const exerciseHistoryQuery = (uid: string, exerciseId: string, max: number): Query<Workout> =>
  query(
    workoutsCol(uid),
    where('exerciseIds', 'array-contains', exerciseId),
    orderBy('date', 'desc'),
    limit(max),
  )

/**
 * Every session, newest first. One person's training is a few hundred small
 * documents at most, and the discography, plaques and volume numbers need
 * them all. Served from the phone's cache after the first load.
 */
export const allWorkoutsQuery = (uid: string): Query<Workout> => query(workoutsCol(uid), orderBy('date', 'desc'))

/** The most recent sessions, newest date first. */
export const recentWorkoutsQuery = (uid: string, max: number): Query<Workout> =>
  query(workoutsCol(uid), orderBy('date', 'desc'), limit(max))

/** Sessions from `from` to `to`, both included. */
export const workoutsBetweenQuery = (uid: string, from: LocalDate, to: LocalDate): Query<Workout> =>
  query(workoutsCol(uid), where('date', '>=', from), where('date', '<=', to))

export async function workoutsWithExercise(
  uid: string,
  exerciseId: string,
  max = 200,
): Promise<GymWorkout[]> {
  const snap = await getDocs(exerciseHistoryQuery(uid, exerciseId, max))
  return snap.docs.map((d) => d.data()).filter((w): w is GymWorkout => w.type === 'gym')
}
