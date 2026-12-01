import type { Equipment, Exercise, MuscleGroup } from '../model/types'

/**
 * The built-in exercise list, copied into your account on first login.
 *
 * To add exercises in a later update: append them with `since` set to the next
 * version and bump BUILT_IN_EXERCISES_VERSION. Only exercises newer than what
 * your account already has get copied, so renames or hides you made are never
 * overwritten. Never change an existing id: old workouts point to it.
 */
export const BUILT_IN_EXERCISES_VERSION = 1

interface BuiltIn {
  id: string
  name: string
  muscleGroup: MuscleGroup
  equipment: Equipment
  since: number
}

const v1 = (
  id: string,
  name: string,
  muscleGroup: MuscleGroup,
  equipment: Equipment,
): BuiltIn => ({ id, name, muscleGroup, equipment, since: 1 })

export const BUILT_IN_EXERCISES: readonly BuiltIn[] = [
  // Chest
  v1('bench-press', 'Bench Press', 'chest', 'barbell'),
  v1('incline-bench-press', 'Incline Bench Press', 'chest', 'barbell'),
  v1('decline-bench-press', 'Decline Bench Press', 'chest', 'barbell'),
  v1('dumbbell-bench-press', 'Dumbbell Bench Press', 'chest', 'dumbbell'),
  v1('incline-dumbbell-press', 'Incline Dumbbell Press', 'chest', 'dumbbell'),
  v1('dumbbell-fly', 'Dumbbell Fly', 'chest', 'dumbbell'),
  v1('cable-fly', 'Cable Fly', 'chest', 'cable'),
  v1('pec-deck', 'Pec Deck', 'chest', 'machine'),
  v1('machine-chest-press', 'Machine Chest Press', 'chest', 'machine'),
  v1('smith-incline-press', 'Smith Machine Incline Press', 'chest', 'smith'),
  v1('push-up', 'Push-up', 'chest', 'bodyweight'),
  v1('dips', 'Dips', 'chest', 'bodyweight'),

  // Back
  v1('deadlift', 'Deadlift', 'back', 'barbell'),
  v1('pull-up', 'Pull-up', 'back', 'bodyweight'),
  v1('chin-up', 'Chin-up', 'back', 'bodyweight'),
  v1('lat-pulldown', 'Lat Pulldown', 'back', 'cable'),
  v1('close-grip-lat-pulldown', 'Close-grip Lat Pulldown', 'back', 'cable'),
  v1('barbell-row', 'Barbell Row', 'back', 'barbell'),
  v1('dumbbell-row', 'Dumbbell Row', 'back', 'dumbbell'),
  v1('seated-cable-row', 'Seated Cable Row', 'back', 'cable'),
  v1('t-bar-row', 'T-Bar Row', 'back', 'barbell'),
  v1('chest-supported-row', 'Chest-supported Row', 'back', 'machine'),
  v1('straight-arm-pulldown', 'Straight-arm Pulldown', 'back', 'cable'),
  v1('shrug', 'Shrug', 'back', 'dumbbell'),
  v1('back-extension', 'Back Extension', 'back', 'bodyweight'),

  // Shoulders
  v1('overhead-press', 'Overhead Press', 'shoulders', 'barbell'),
  v1('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'shoulders', 'dumbbell'),
  v1('arnold-press', 'Arnold Press', 'shoulders', 'dumbbell'),
  v1('machine-shoulder-press', 'Machine Shoulder Press', 'shoulders', 'machine'),
  v1('lateral-raise', 'Lateral Raise', 'shoulders', 'dumbbell'),
  v1('cable-lateral-raise', 'Cable Lateral Raise', 'shoulders', 'cable'),
  v1('front-raise', 'Front Raise', 'shoulders', 'dumbbell'),
  v1('rear-delt-fly', 'Rear Delt Fly', 'shoulders', 'dumbbell'),
  v1('reverse-pec-deck', 'Reverse Pec Deck', 'shoulders', 'machine'),
  v1('face-pull', 'Face Pull', 'shoulders', 'cable'),
  v1('upright-row', 'Upright Row', 'shoulders', 'barbell'),

  // Biceps
  v1('barbell-curl', 'Barbell Curl', 'biceps', 'barbell'),
  v1('ez-bar-curl', 'EZ-bar Curl', 'biceps', 'barbell'),
  v1('dumbbell-curl', 'Dumbbell Curl', 'biceps', 'dumbbell'),
  v1('hammer-curl', 'Hammer Curl', 'biceps', 'dumbbell'),
  v1('incline-dumbbell-curl', 'Incline Dumbbell Curl', 'biceps', 'dumbbell'),
  v1('preacher-curl', 'Preacher Curl', 'biceps', 'machine'),
  v1('cable-curl', 'Cable Curl', 'biceps', 'cable'),

  // Triceps
  v1('triceps-pushdown', 'Triceps Pushdown', 'triceps', 'cable'),
  v1('overhead-triceps-extension', 'Overhead Triceps Extension', 'triceps', 'cable'),
  v1('skull-crusher', 'Skull Crusher', 'triceps', 'barbell'),
  v1('close-grip-bench-press', 'Close-grip Bench Press', 'triceps', 'barbell'),
  v1('dumbbell-kickback', 'Dumbbell Kickback', 'triceps', 'dumbbell'),

  // Quads
  v1('back-squat', 'Back Squat', 'quads', 'barbell'),
  v1('front-squat', 'Front Squat', 'quads', 'barbell'),
  v1('smith-squat', 'Smith Machine Squat', 'quads', 'smith'),
  v1('goblet-squat', 'Goblet Squat', 'quads', 'dumbbell'),
  v1('leg-press', 'Leg Press', 'quads', 'machine'),
  v1('hack-squat', 'Hack Squat', 'quads', 'machine'),
  v1('bulgarian-split-squat', 'Bulgarian Split Squat', 'quads', 'dumbbell'),
  v1('walking-lunge', 'Walking Lunge', 'quads', 'dumbbell'),
  v1('leg-extension', 'Leg Extension', 'quads', 'machine'),

  // Hamstrings & glutes
  v1('romanian-deadlift', 'Romanian Deadlift', 'hamstrings', 'barbell'),
  v1('lying-leg-curl', 'Lying Leg Curl', 'hamstrings', 'machine'),
  v1('seated-leg-curl', 'Seated Leg Curl', 'hamstrings', 'machine'),
  v1('hip-thrust', 'Hip Thrust', 'glutes', 'barbell'),
  v1('hip-abduction', 'Hip Abduction', 'glutes', 'machine'),
  v1('cable-kickback', 'Cable Glute Kickback', 'glutes', 'cable'),

  // Calves
  v1('standing-calf-raise', 'Standing Calf Raise', 'calves', 'machine'),
  v1('seated-calf-raise', 'Seated Calf Raise', 'calves', 'machine'),

  // Core
  v1('hanging-leg-raise', 'Hanging Leg Raise', 'core', 'bodyweight'),
  v1('cable-crunch', 'Cable Crunch', 'core', 'cable'),
  v1('ab-wheel-rollout', 'Ab Wheel Rollout', 'core', 'bodyweight'),
  v1('crunch', 'Crunch', 'core', 'bodyweight'),
  v1('decline-sit-up', 'Decline Sit-up', 'core', 'bodyweight'),
]

/** Built-ins your account doesn't have yet, ready to write. */
export function builtInsToSeed(seededVersion: number, now: number): Exercise[] {
  return BUILT_IN_EXERCISES.filter((b) => b.since > seededVersion).map((b) => ({
    id: b.id,
    name: b.name,
    muscleGroup: b.muscleGroup,
    equipment: b.equipment,
    custom: false,
    archived: false,
    restSeconds: null,
    createdAt: now,
    updatedAt: now,
  }))
}

/**
 * Tidies a typed name: trims spaces, and title-cases it when typed all in
 * lowercase ("landmine press" → "Landmine Press"). Otherwise keeps your casing.
 */
export function tidyExerciseName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ')
  return clean === clean.toLowerCase() ? clean.replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase()) : clean
}

/** "  bench   PRESS " → "bench press", for duplicate checks. */
export function normalizeExerciseName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** The existing (non-archived) exercise with the same name, if any. */
export function findDuplicateExercise(
  name: string,
  existing: readonly Exercise[],
): Exercise | undefined {
  const target = normalizeExerciseName(name)
  return existing.find((e) => !e.archived && normalizeExerciseName(e.name) === target)
}
