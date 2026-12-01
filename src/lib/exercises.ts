import { doc, setDoc, updateDoc } from 'firebase/firestore'
import { tidyExerciseName } from '../data/builtInExercises'
import type { Equipment, Exercise, MuscleGroup } from '../model/types'
import { exerciseRef, exercisesCol } from './refs'
import { fireAndForget } from './sync'

/** The "Add exercise" button. Check findDuplicateExercise() first in the UI. */
export function addCustomExercise(
  uid: string,
  input: { name: string; muscleGroup: MuscleGroup; equipment: Equipment },
): Exercise {
  const now = Date.now()
  const exercise: Exercise = {
    id: doc(exercisesCol(uid)).id,
    name: tidyExerciseName(input.name),
    muscleGroup: input.muscleGroup,
    equipment: input.equipment,
    custom: true,
    archived: false,
    restSeconds: null,
    createdAt: now,
    updatedAt: now,
  }
  fireAndForget(setDoc(exerciseRef(uid, exercise.id), exercise), `add exercise "${exercise.name}"`)
  return exercise
}

/** Hides an exercise from pickers. Old workouts keep showing it by name. */
export function setExerciseArchived(uid: string, exerciseId: string, archived: boolean): void {
  fireAndForget(
    updateDoc(exerciseRef(uid, exerciseId), { archived, updatedAt: Date.now() }),
    'archive exercise',
  )
}

/** The rest timer length for one exercise, remembered for next time. */
export function setExerciseRest(uid: string, exerciseId: string, restSeconds: number | null): void {
  fireAndForget(
    updateDoc(exerciseRef(uid, exerciseId), { restSeconds, updatedAt: Date.now() }),
    'set rest time',
  )
}
