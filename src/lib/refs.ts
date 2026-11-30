import {
  collection,
  doc,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import type { DayLog, Exercise, Food, LocalDate, UserSettings, Workout } from '../model/types'
import { db } from './firebase'

/**
 * Typed Firestore references. Every path in the app goes through here, so the
 * layout below is the single source of truth:
 *
 *   users/{uid}                  UserSettings
 *   users/{uid}/exercises/{id}   Exercise
 *   users/{uid}/workouts/{id}    Workout
 *   users/{uid}/foods/{id}       Food
 *   users/{uid}/days/{date}      DayLog
 */

function typed<T>(): FirestoreDataConverter<T, DocumentData> {
  return {
    toFirestore: (value) => value as DocumentData,
    fromFirestore: (snap: QueryDocumentSnapshot) => snap.data() as T,
  }
}

const settingsConverter = typed<UserSettings>()
const exerciseConverter = typed<Exercise>()
const workoutConverter = typed<Workout>()
const foodConverter = typed<Food>()
const dayConverter = typed<DayLog>()

export const settingsRef = (uid: string): DocumentReference<UserSettings> =>
  doc(db, 'users', uid).withConverter(settingsConverter)

export const exercisesCol = (uid: string): CollectionReference<Exercise> =>
  collection(db, 'users', uid, 'exercises').withConverter(exerciseConverter)

export const exerciseRef = (uid: string, id: string): DocumentReference<Exercise> =>
  doc(exercisesCol(uid), id)

export const workoutsCol = (uid: string): CollectionReference<Workout> =>
  collection(db, 'users', uid, 'workouts').withConverter(workoutConverter)

export const workoutRef = (uid: string, id: string): DocumentReference<Workout> =>
  doc(workoutsCol(uid), id)

export const foodsCol = (uid: string): CollectionReference<Food> =>
  collection(db, 'users', uid, 'foods').withConverter(foodConverter)

export const dayRef = (uid: string, date: LocalDate): DocumentReference<DayLog> =>
  doc(db, 'users', uid, 'days', date).withConverter(dayConverter)
