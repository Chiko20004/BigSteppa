import type { ExerciseEntry, Workout, WorkSet } from '../model/types'
import { estimated1RM } from './progression'

export type PRKind = 'weight' | 'e1rm' | 'reps'

const PR_WORDS: Record<PRKind, string> = {
  weight: 'heaviest ever',
  e1rm: 'best est. 1RM',
  reps: 'most reps ever',
}

/** "Heaviest ever and best est. 1RM" */
export function prLabel(kinds: readonly PRKind[]): string {
  const text = kinds.map((k) => PR_WORDS[k]).join(' and ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Your best numbers for an exercise before a given session. */
export interface Bests {
  kg: number
  e1rm: number
  /** Most reps in a set with no added weight. */
  bodyweightReps: number
  sessions: number
}

const counts = (s: WorkSet): boolean => !s.warmup && s.reps > 0

/** Bests from every session before `current` (working sets only). */
export function bestsBefore(
  history: readonly Workout[],
  exerciseId: string,
  current: Pick<Workout, 'id' | 'date' | 'startedAt'>,
): Bests {
  const bests: Bests = { kg: 0, e1rm: 0, bodyweightReps: 0, sessions: 0 }
  for (const w of history) {
    if (w.type !== 'gym' || w.id === current.id) continue
    if (w.date > current.date || (w.date === current.date && w.startedAt >= current.startedAt)) continue
    const sets = w.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter(counts))
    if (sets.length === 0) continue
    bests.sessions += 1
    for (const s of sets) {
      bests.kg = Math.max(bests.kg, s.kg)
      bests.e1rm = Math.max(bests.e1rm, estimated1RM(s.kg, s.reps))
      if (s.kg === 0) bests.bodyweightReps = Math.max(bests.bodyweightReps, s.reps)
    }
  }
  return bests
}

/**
 * Which sets in this session are records, by row index. Each set has to beat
 * everything before it, including earlier sets today, so only real jumps light
 * up. Nothing is a record the first time you do an exercise.
 */
export function findPRs(sets: readonly WorkSet[], before: Bests): Map<number, PRKind[]> {
  const prs = new Map<number, PRKind[]>()
  if (before.sessions === 0) return prs
  const best = { ...before }
  sets.forEach((s, i) => {
    if (!counts(s)) return
    const kinds: PRKind[] = []
    if (s.kg > 0) {
      const e = estimated1RM(s.kg, s.reps)
      if (s.kg > best.kg) kinds.push('weight')
      if (e > best.e1rm) kinds.push('e1rm')
      best.kg = Math.max(best.kg, s.kg)
      best.e1rm = Math.max(best.e1rm, e)
    } else if (s.reps > best.bodyweightReps) {
      kinds.push('reps')
      best.bodyweightReps = s.reps
    }
    if (kinds.length > 0) prs.set(i, kinds)
  })
  return prs
}

/** A record set, for the summary after a workout. */
export interface PRHit {
  exerciseId: string
  set: WorkSet
  kinds: PRKind[]
}

/** The best record per exercise: the last one flagged is the biggest jump. */
export function strongestPerExercise(hits: readonly PRHit[]): PRHit[] {
  const byExercise = new Map<string, PRHit>()
  for (const h of hits) byExercise.set(h.exerciseId, h)
  return [...byExercise.values()]
}

export interface WorkoutStats {
  exercises: number
  sets: number
  volumeKg: number
}

export function workoutStats(entries: readonly ExerciseEntry[]): WorkoutStats {
  const working = entries.map((e) => e.sets.filter(counts))
  return {
    exercises: working.filter((sets) => sets.length > 0).length,
    sets: working.reduce((n, sets) => n + sets.length, 0),
    volumeKg: Math.round(working.flat().reduce((sum, s) => sum + s.kg * s.reps, 0)),
  }
}
