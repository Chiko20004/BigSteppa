import type { ExerciseEntry, GymWorkout, LocalDate, WorkSet } from '../model/types'

const round1 = (n: number): number => Math.round(n * 10) / 10

/**
 * Estimated one-rep max (Epley). Only meaningful for loaded sets: returns 0
 * when there's no added weight, so bodyweight moves compare on reps instead.
 */
export function estimated1RM(kg: number, reps: number): number {
  if (kg <= 0 || reps <= 0) return 0
  if (reps === 1) return kg
  return round1(kg * (1 + reps / 30))
}

/** Sets that count: not warmups, and at least one rep. */
export function workingSets(sets: readonly WorkSet[]): WorkSet[] {
  return sets.filter((s) => !s.warmup && s.reps > 0)
}

/** The exercises in a session, in order, without duplicates. */
export function exerciseIdsOf(entries: readonly ExerciseEntry[]): string[] {
  return [...new Set(entries.map((e) => e.exerciseId))]
}

/** Best first: highest estimated 1RM, then heaviest, then most reps. */
export function compareSets(a: WorkSet, b: WorkSet): number {
  return (
    estimated1RM(b.kg, b.reps) - estimated1RM(a.kg, a.reps) || b.kg - a.kg || b.reps - a.reps
  )
}

export interface ExerciseSummary {
  workoutId: string
  date: LocalDate
  startedAt: number
  /** Working sets in the order you did them (warmups removed). */
  sets: WorkSet[]
  bestSet: WorkSet | null
  topKg: number
  totalReps: number
  /** Sum of kg × reps across working sets. */
  volumeKg: number
  estimated1RM: number
}

/** How an exercise went in one session, or null if it wasn't done that day. */
export function summarize(workout: GymWorkout, exerciseId: string): ExerciseSummary | null {
  const entries = workout.entries.filter((e) => e.exerciseId === exerciseId)
  if (entries.length === 0) return null

  const sets = workingSets(entries.flatMap((e) => e.sets))
  const bestSet = [...sets].sort(compareSets)[0] ?? null
  return {
    workoutId: workout.id,
    date: workout.date,
    startedAt: workout.startedAt,
    sets,
    bestSet,
    topKg: Math.max(0, ...sets.map((s) => s.kg)),
    totalReps: sets.reduce((sum, s) => sum + s.reps, 0),
    volumeKg: round1(sets.reduce((sum, s) => sum + s.kg * s.reps, 0)),
    estimated1RM: bestSet ? estimated1RM(bestSet.kg, bestSet.reps) : 0,
  }
}

const chronological = (a: ExerciseSummary, b: ExerciseSummary): number =>
  a.date.localeCompare(b.date) || a.startedAt - b.startedAt

export interface SetPair {
  /** 1-based set number. */
  setNumber: number
  before: WorkSet | null
  after: WorkSet | null
}

export interface SessionComparison {
  before: ExerciseSummary
  after: ExerciseSummary
  /** Set 1 vs set 1, set 2 vs set 2… null where one session did fewer sets. */
  pairs: SetPair[]
  /** after − before. Positive means progress. */
  change: { topKg: number; totalReps: number; volumeKg: number; estimated1RM: number }
}

/**
 * Side-by-side comparison of one exercise across two sessions. Argument order
 * doesn't matter: the earlier session is always `before`.
 */
export function compareSessions(
  a: GymWorkout,
  b: GymWorkout,
  exerciseId: string,
): SessionComparison | null {
  const sa = summarize(a, exerciseId)
  const sb = summarize(b, exerciseId)
  if (!sa || !sb) return null

  const [before, after] = [sa, sb].sort(chronological) as [ExerciseSummary, ExerciseSummary]
  const count = Math.max(before.sets.length, after.sets.length)
  const pairs: SetPair[] = Array.from({ length: count }, (_, i) => ({
    setNumber: i + 1,
    before: before.sets[i] ?? null,
    after: after.sets[i] ?? null,
  }))

  return {
    before,
    after,
    pairs,
    change: {
      topKg: round1(after.topKg - before.topKg),
      totalReps: after.totalReps - before.totalReps,
      volumeKg: round1(after.volumeKg - before.volumeKg),
      estimated1RM: round1(after.estimated1RM - before.estimated1RM),
    },
  }
}

/** One point per session that included the exercise, oldest first (for charts). */
export function progressionSeries(
  workouts: readonly GymWorkout[],
  exerciseId: string,
): ExerciseSummary[] {
  return workouts
    .map((w) => summarize(w, exerciseId))
    .filter((s): s is ExerciseSummary => s !== null && s.sets.length > 0)
    .sort(chronological)
}
