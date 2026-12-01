/**
 * The app's data model. Every type here maps 1:1 to what is stored in Firestore.
 *
 * Conventions:
 * - Missing values are `null`, never `undefined` (Firestore rejects undefined).
 * - Timestamps are epoch milliseconds from the phone's clock (works offline).
 * - Calendar days are `LocalDate` strings in the user's local time zone.
 */

/** A calendar day in local time, "YYYY-MM-DD". Never derived from UTC. */
export type LocalDate = string

/** Epoch milliseconds. */
export type Millis = number

// ─── Settings ────────────────────────────────────────────────────────────────

export type Sex = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type GoalDirection = 'lose' | 'maintain' | 'gain'

/** What the goal calculator needs, apart from weight (taken from the latest weigh-in). */
export interface BodyProfile {
  sex: Sex
  birthYear: number
  heightCm: number
  activity: ActivityLevel
  direction: GoalDirection
}

/** Stored at users/{uid}. Read it through normalizeSettings(): older documents may lack fields. */
export interface UserSettings {
  body: BodyProfile | null
  /** Your own numbers. When set they win over the calculator. */
  manualCalorieGoal: number | null
  manualProteinGoalG: number | null
  /** Lifts shown on Home, in display order. */
  trackedExerciseIds: string[]
  /** The gym session in progress, resumed when you reopen the app. */
  activeWorkoutId: string | null
  /** Rest timer length; the ± buttons on the timer change it. */
  restSeconds: number
  /** Gym or sport sessions a week that keep the training streak going. */
  weeklyTarget: number
  /** Version of the built-in exercise list already copied into this account. */
  seededExercisesVersion: number
  updatedAt: Millis
}

export function defaultSettings(now: Millis): UserSettings {
  return {
    body: null,
    manualCalorieGoal: null,
    manualProteinGoalG: null,
    trackedExerciseIds: [],
    activeWorkoutId: null,
    restSeconds: 120,
    weeklyTarget: 3,
    seededExercisesVersion: 0,
    updatedAt: now,
  }
}

/** Fills in anything an older settings document is missing. */
export function normalizeSettings(raw: Partial<UserSettings> | null | undefined): UserSettings {
  return { ...defaultSettings(0), ...raw }
}

// ─── Body weight ─────────────────────────────────────────────────────────────

/** Stored at users/{uid}/weighIns/{date}. One per day; a second weigh-in replaces the first. */
export interface WeighIn {
  date: LocalDate
  kg: number
  loggedAt: Millis
}

// ─── Exercises ───────────────────────────────────────────────────────────────

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'smith', 'bodyweight'] as const
export type Equipment = (typeof EQUIPMENT)[number]

/** Stored at users/{uid}/exercises/{id}. */
export interface Exercise {
  id: string
  name: string
  muscleGroup: MuscleGroup
  equipment: Equipment
  /** False for the built-in list, true for exercises added with "Add exercise". */
  custom: boolean
  /** Hidden from pickers but kept so old workouts still show its name. Never hard-deleted. */
  archived: boolean
  /** Rest after each set. Null follows your default rest; 0 turns the timer off. */
  restSeconds: number | null
  createdAt: Millis
  updatedAt: Millis
}

/** Fills in fields older exercise documents don't have. */
export function normalizeExercise(raw: Omit<Exercise, 'restSeconds'> & Partial<Pick<Exercise, 'restSeconds'>>): Exercise {
  return { ...raw, restSeconds: raw.restSeconds ?? null }
}

// ─── Workouts ────────────────────────────────────────────────────────────────

export interface WorkSet {
  /** For bodyweight moves this is the ADDED weight, so 0 means bodyweight only. */
  kg: number
  reps: number
  /** Warmup sets are kept in the log but excluded from comparisons and PRs. */
  warmup: boolean
}

export interface ExerciseEntry {
  exerciseId: string
  sets: WorkSet[]
  note: string | null
}

interface WorkoutBase {
  id: string
  date: LocalDate
  startedAt: Millis
  /** Null while a gym session is still in progress. */
  durationMin: number | null
  notes: string | null
  updatedAt: Millis
}

export interface GymWorkout extends WorkoutBase {
  type: 'gym'
  /** Exercises in this session, in order. Lets Firestore find "every session with bench". */
  exerciseIds: string[]
  entries: ExerciseEntry[]
}

export interface SportWorkout extends WorkoutBase {
  type: 'sport'
  /** Free text with suggestions: "Running", "Football", "Swimming"... */
  activity: string
  distanceKm: number | null
}

/** Stored at users/{uid}/workouts/{id}. */
export type Workout = GymWorkout | SportWorkout

// ─── Food ────────────────────────────────────────────────────────────────────

export interface Macros {
  kcal: number
  proteinG: number
  /** Stored when known (Open Food Facts has them), not shown in v1. */
  carbsG: number | null
  fatG: number | null
}

/** Stored at users/{uid}/foods/{id}. Your personal food library. */
export interface Food {
  id: string
  name: string
  brand: string | null
  barcode: string | null
  per100g: Macros
  servingG: number | null
  source: 'manual' | 'barcode'
  updatedAt: Millis
}

export type FoodLogSource = 'manual' | 'barcode' | 'photo'

/**
 * One thing you ate. The macros are a snapshot taken when you logged it,
 * so correcting a food in your library later never rewrites past days.
 */
export interface FoodLogEntry extends Macros {
  id: string
  /** Null for one-off entries, e.g. a photo estimate not saved to the library. */
  foodId: string | null
  name: string
  /** Null when the portion is an estimate without a weight (photo). */
  grams: number | null
  loggedAt: Millis
  source: FoodLogSource
}

/**
 * Stored at users/{uid}/days/{LocalDate}: everything eaten that day.
 * Entries are keyed by id (not a list) so each one is its own field in
 * Firestore: two offline edits to different entries merge instead of
 * one overwriting the other.
 */
export interface DayLog {
  date: LocalDate
  entries: Record<string, FoodLogEntry>
  updatedAt: Millis
}

// ─── Steps ───────────────────────────────────────────────────────────────────

/**
 * Stored at users/{uid}/steps/{date}. Written by the Apple Shortcut (not the
 * app), which sends text; read it with parseSteps() and parseSyncTime().
 */
export interface StepsDay {
  date: LocalDate
  steps: unknown
  time?: unknown
}
