import {
  collection,
  doc,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import {
  normalizeExercise,
  normalizeSettings,
  type DayLog,
  type Exercise,
  type Food,
  type LocalDate,
  type StepsDay,
  type UserSettings,
  type WeighIn,
  type Workout,
} from '../model/types'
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
 *   users/{uid}/weighIns/{date}  WeighIn
 *   users/{uid}/steps/{date}     StepsDay (written by the Apple Shortcut)
 */

function typed<T>(): FirestoreDataConverter<T, DocumentData> {
  return {
    toFirestore: (value) => value as DocumentData,
    fromFirestore: (snap: QueryDocumentSnapshot) => snap.data() as T,
  }
}

const settingsConverter: FirestoreDataConverter<UserSettings, DocumentData> = {
  toFirestore: (value) => value as DocumentData,
  fromFirestore: (snap: QueryDocumentSnapshot) =>
    normalizeSettings(snap.data() as Partial<UserSettings>),
}
const exerciseConverter: FirestoreDataConverter<Exercise, DocumentData> = {
  toFirestore: (value) => value as DocumentData,
  fromFirestore: (snap: QueryDocumentSnapshot) => normalizeExercise(snap.data() as Exercise),
}
const workoutConverter = typed<Workout>()
const foodConverter = typed<Food>()
const dayConverter = typed<DayLog>()
const weighInConverter = typed<WeighIn>()
const stepsConverter = typed<StepsDay>()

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

export const daysCol = (uid: string): CollectionReference<DayLog> =>
  collection(db, 'users', uid, 'days').withConverter(dayConverter)

export const dayRef = (uid: string, date: LocalDate): DocumentReference<DayLog> => doc(daysCol(uid), date)

export const weighInsCol = (uid: string): CollectionReference<WeighIn> =>
  collection(db, 'users', uid, 'weighIns').withConverter(weighInConverter)

export const weighInRef = (uid: string, date: LocalDate): DocumentReference<WeighIn> =>
  doc(weighInsCol(uid), date)

export const stepsRef = (uid: string, date: LocalDate): DocumentReference<StepsDay> =>
  doc(db, 'users', uid, 'steps', date).withConverter(stepsConverter)
