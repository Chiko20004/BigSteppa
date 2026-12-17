import type { Exercise, LocalDate, MuscleGroup, Workout, WorkSet } from '../model/types'
import { addDays, daysBetween } from './dates'
import type { ExerciseSummary } from './progression'

/** "today", "yesterday", "3 days ago", "in 2 days" (for a mistyped future date). */
export function relativeDay(date: LocalDate, today: LocalDate): string {
  const diff = daysBetween(date, today)
  if (diff === 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff > 1) return `${diff} days ago`
  return diff === -1 ? 'tomorrow' : `in ${-diff} days`
}

const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
}

export const muscleLabel = (group: MuscleGroup): string => MUSCLE_LABEL[group]

/**
 * A name for a session without typing one: the activity for sport, otherwise
 * the two muscle groups with the most exercises, e.g. "Chest and triceps".
 */
export function sessionLabel(workout: Workout, exercisesById: ReadonlyMap<string, Exercise>): string {
  if (workout.type === 'sport') return workout.activity
  const counts = new Map<MuscleGroup, number>()
  for (const id of workout.exerciseIds) {
    const group = exercisesById.get(id)?.muscleGroup
    if (group) counts.set(group, (counts.get(group) ?? 0) + 1)
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([group]) => MUSCLE_LABEL[group])
  if (top.length === 0) return 'Gym session'
  return top.length === 1 ? (top[0] ?? 'Gym session') : `${top[0]} and ${top[1]?.toLowerCase()}`
}

/** Monday to Sunday of the week containing `today`. */
export function weekOf(today: LocalDate): LocalDate[] {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number]
  const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7 // Monday = 0
  const monday = addDays(today, -weekday)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

/** "This week", "Last week", then "Week of 30 Nov" (the Monday). */
export function weekLabel(date: LocalDate, today: LocalDate): string {
  const monday = weekOf(date)[0] ?? date
  const thisMonday = weekOf(today)[0] ?? today
  if (monday === thisMonday) return 'This week'
  if (monday === addDays(thisMonday, -7)) return 'Last week'
  const [y, m, d] = monday.split('-').map(Number) as [number, number, number]
  return `Week of ${dayMonth.format(new Date(y, m - 1, d))}`
}

/** Sessions grouped by week, newest first, keeping the order they come in. */
export function groupByWeek<T extends { date: LocalDate }>(items: readonly T[], today: LocalDate): { label: string; items: T[] }[] {
  const groups: { label: string; items: T[] }[] = []
  for (const item of items) {
    const label = weekLabel(item.date, today)
    const last = groups.at(-1)
    if (last?.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }
  return groups
}

export type LiftChange =
  | { kind: 'first' }
  | { kind: 'kg'; delta: number }
  | { kind: 'reps'; delta: number }
  | { kind: 'same' }
  /** Weight and reps moved in opposite directions: show last time's set and let you judge. */
  | { kind: 'tradeoff'; previous: WorkSet }

/**
 * How your best set moved since the previous session. A weight change is
 * only reported on its own when reps didn't move the other way, so 80 × 8 →
 * 85 × 6 is never shown as a plain "+5 kg".
 */
export function liftChange(latest: ExerciseSummary, previous: ExerciseSummary | null): LiftChange {
  const now = latest.bestSet
  const before = previous?.bestSet
  if (!now || !before) return { kind: 'first' }
  const kg = Math.round((now.kg - before.kg) * 10) / 10
  const reps = now.reps - before.reps
  if (kg === 0) return reps === 0 ? { kind: 'same' } : { kind: 'reps', delta: reps }
  if ((kg > 0 && reps >= 0) || (kg < 0 && reps <= 0)) return { kind: 'kg', delta: kg }
  return { kind: 'tradeoff', previous: before }
}
