/**
 * The music side of BigSteppa: sessions are releases with volume numbers and
 * covers, milestones are gold and platinum plaques, and the next set is
 * suggested from last time.
 */
import type { Equipment, Exercise, GymWorkout, LocalDate, MuscleGroup, Workout, WorkSet } from '../model/types'
import { sessionLabel } from './home'
import { weeklyStreak } from './streaks'

export type CoverKind = 'push' | 'pull' | 'legs' | 'sport'

const KIND_OF_GROUP: Record<MuscleGroup, CoverKind> = {
  chest: 'push',
  shoulders: 'push',
  triceps: 'push',
  back: 'pull',
  biceps: 'pull',
  quads: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  core: 'push',
}

/** Which cover style a session gets, from the muscles most of its exercises train. */
export function coverKind(workout: Workout, exercisesById: ReadonlyMap<string, Exercise>): CoverKind {
  if (workout.type === 'sport') return 'sport'
  const counts = new Map<CoverKind, number>()
  for (const id of workout.exerciseIds) {
    const group = exercisesById.get(id)?.muscleGroup
    if (group) counts.set(KIND_OF_GROUP[group], (counts.get(KIND_OF_GROUP[group]) ?? 0) + 1)
  }
  let best: CoverKind = 'push'
  let most = 0
  for (const [kind, n] of counts) {
    if (n > most) {
      best = kind
      most = n
    }
  }
  return best
}

const isDone = (w: Workout): boolean => w.durationMin !== null

const chronological = (a: Workout, b: Workout): number => a.date.localeCompare(b.date) || a.startedAt - b.startedAt

/** Volume numbers: your first finished session is Vol. 1, the next Vol. 2, and so on. */
export function releaseNumbers(workouts: readonly Workout[]): Map<string, number> {
  const done = workouts.filter(isDone).sort(chronological)
  return new Map(done.map((w, i) => [w.id, i + 1]))
}

/** The next session's number, for the one being recorded. */
export const nextRelease = (workouts: readonly Workout[]): number => workouts.filter(isDone).length + 1

// ─── Suggestions ─────────────────────────────────────────────────────────────

/** How much heavier to suggest, by equipment. Dumbbells usually go up 2 kg at a time. */
const STEP: Record<Equipment, number> = {
  barbell: 2.5,
  smith: 2.5,
  machine: 2.5,
  cable: 2.5,
  dumbbell: 2,
  bodyweight: 0,
}

export interface Suggestion extends WorkSet {
  /** Heavier (or one more rep) than last time. */
  up: boolean
}

/**
 * The set to suggest at `index`, from the same exercise last time. If every
 * working set last time got within one rep of the first, it's time to go up:
 * one step heavier, or one more rep with no added weight.
 */
export function suggestSet(previous: readonly WorkSet[], index: number, equipment: Equipment): Suggestion | null {
  const prev = previous[index] ?? previous.findLast((s) => !s.warmup) ?? previous.at(-1)
  if (!prev) return null
  if (prev.warmup && index < previous.length) return { ...prev, up: false }
  const working = previous.filter((s) => !s.warmup && s.reps > 0)
  const target = working[0]?.reps ?? 0
  const earned = working.length > 0 && working.every((s) => s.reps >= target - 1)
  const base = { kg: prev.kg, reps: prev.reps, warmup: false }
  if (!earned) return { ...base, up: false }
  if (prev.kg > 0 && STEP[equipment] > 0) return { ...base, kg: prev.kg + STEP[equipment], up: true }
  if (prev.kg === 0) return { ...base, reps: prev.reps + 1, up: true }
  return { ...base, up: false }
}

// ─── Plaques ─────────────────────────────────────────────────────────────────

export interface Plaque {
  id: string
  kind: 'gold' | 'platinum'
  name: string
  have: number
  need: number
  unit?: string
}

export const isCertified = (p: Plaque): boolean => p.have >= p.need

/** Milestones, worked out from every finished session. */
export function plaques(workouts: readonly Workout[], today: LocalDate, weeklyTarget: number): Plaque[] {
  const done = workouts.filter(isDone)
  const gym = done.filter((w): w is GymWorkout => w.type === 'gym')
  const working = gym.flatMap((w) => w.entries.flatMap((e) => e.sets.filter((s) => !s.warmup && s.reps > 0)))
  const tonnes = Math.floor(working.reduce((t, s) => t + s.kg * s.reps, 0) / 1000)
  const bench = Math.max(
    0,
    ...gym.flatMap((w) =>
      w.entries.filter((e) => e.exerciseId === 'bench-press').flatMap((e) => e.sets.filter((s) => !s.warmup && s.reps > 0).map((s) => s.kg)),
    ),
  )
  const weeks = weeklyStreak(
    done.map((w) => w.date),
    today,
    weeklyTarget,
  ).weeks
  return [
    { id: 'sessions-10', kind: 'gold', name: '10 sessions', have: done.length, need: 10 },
    { id: 'sessions-50', kind: 'gold', name: '50 sessions', have: done.length, need: 50 },
    { id: 'tonnes-100', kind: 'platinum', name: '100 tonnes moved', have: tonnes, need: 100 },
    { id: 'bench-100', kind: 'gold', name: '100 kg bench', have: bench, need: 100, unit: 'kg' },
    { id: 'weeks-10', kind: 'gold', name: '10 weeks on the chart', have: weeks, need: 10 },
    { id: 'sessions-100', kind: 'platinum', name: '100 sessions', have: done.length, need: 100 },
  ]
}

/** Plaques earned by the latest session: certified now, not before. */
export function newlyCertified(before: readonly Plaque[], after: readonly Plaque[]): Plaque[] {
  const had = new Set(before.filter(isCertified).map((p) => p.id))
  return after.filter((p) => isCertified(p) && !had.has(p.id))
}

// ─── Rotation ────────────────────────────────────────────────────────────────

const ROTATION: CoverKind[] = ['push', 'pull', 'legs']

/**
 * Your recent sessions to queue up from: the latest of each kind of day, with
 * the one that comes next in a push, pull, legs rotation first.
 */
export function setlists(workouts: readonly Workout[], exercisesById: ReadonlyMap<string, Exercise>): GymWorkout[] {
  const gym = workouts
    .filter((w): w is GymWorkout => w.type === 'gym' && isDone(w) && w.entries.length > 0)
    .sort((a, b) => chronological(b, a))
  const latest = new Map<string, GymWorkout>()
  for (const w of gym) {
    const label = sessionLabel(w, exercisesById)
    if (!latest.has(label)) latest.set(label, w)
  }
  const last = gym[0]
  const next = last ? ROTATION[(ROTATION.indexOf(coverKind(last, exercisesById)) + 1) % ROTATION.length] : undefined
  return [...latest.values()]
    .slice(0, 4)
    .sort((a, b) => Number(coverKind(b, exercisesById) === next) - Number(coverKind(a, exercisesById) === next))
}
