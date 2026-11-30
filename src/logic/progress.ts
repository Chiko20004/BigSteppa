import type { LocalDate, WeighIn, WorkSet, Workout } from '../model/types'
import { addDays, daysBetween } from './dates'
import { estimated1RM, type ExerciseSummary } from './progression'

// ─── Exercise charts ─────────────────────────────────────────────────────────

export type Metric = 'e1rm' | 'top' | 'volume' | 'reps'

export const METRICS: readonly { id: Metric; label: string; unit: string }[] = [
  { id: 'e1rm', label: 'Est. 1RM', unit: 'kg' },
  { id: 'top', label: 'Top weight', unit: 'kg' },
  { id: 'volume', label: 'Volume', unit: 'kg' },
  { id: 'reps', label: 'Best reps', unit: 'reps' },
]

/** Sessions with no added weight at all (pull-ups, dips…): progress is measured in reps. */
export const isBodyweight = (sessions: readonly ExerciseSummary[]): boolean =>
  sessions.length > 0 && sessions.every((s) => s.topKg === 0)

export const defaultMetric = (sessions: readonly ExerciseSummary[]): Metric =>
  isBodyweight(sessions) ? 'reps' : 'e1rm'

export function metricValue(s: ExerciseSummary, metric: Metric): number {
  switch (metric) {
    case 'e1rm':
      return s.estimated1RM
    case 'top':
      return s.topKg
    case 'volume':
      return s.volumeKg
    case 'reps':
      return Math.max(0, ...s.sets.map((x) => x.reps))
  }
}

// ─── Records ─────────────────────────────────────────────────────────────────

export interface SetRecord {
  set: WorkSet
  date: LocalDate
}

export interface Records {
  /** Heaviest set; more reps wins a tie. */
  heaviest: SetRecord | null
  /** Highest estimated 1RM from any single set. */
  best1RM: (SetRecord & { value: number }) | null
  /** Most reps in one set (the record that matters for bodyweight moves). */
  mostReps: SetRecord | null
  /** Highest kg × reps total in one session. */
  bestVolume: { value: number; date: LocalDate } | null
}

/** Personal records across sessions (working sets only; warmups never count). */
export function personalRecords(sessions: readonly ExerciseSummary[]): Records {
  const records: Records = { heaviest: null, best1RM: null, mostReps: null, bestVolume: null }
  for (const s of sessions) {
    for (const set of s.sets) {
      const h = records.heaviest
      if (!h || set.kg > h.set.kg || (set.kg === h.set.kg && set.reps > h.set.reps)) {
        records.heaviest = { set, date: s.date }
      }
      const e = estimated1RM(set.kg, set.reps)
      if (e > 0 && (!records.best1RM || e > records.best1RM.value)) records.best1RM = { set, date: s.date, value: e }
      if (!records.mostReps || set.reps > records.mostReps.set.reps) records.mostReps = { set, date: s.date }
    }
    if (s.volumeKg > 0 && (!records.bestVolume || s.volumeKg > records.bestVolume.value)) {
      records.bestVolume = { value: s.volumeKg, date: s.date }
    }
  }
  return records
}

/**
 * Sessions (oldest first) that beat everything before them on the chart's
 * metric. The first session isn't a PR: there was nothing to beat.
 */
export function prSessions(sessions: readonly ExerciseSummary[], metric: Metric): Set<string> {
  const prs = new Set<string>()
  let best = -Infinity
  sessions.forEach((s, i) => {
    const v = metricValue(s, metric)
    if (i > 0 && v > best) prs.add(s.workoutId)
    best = Math.max(best, v)
  })
  return prs
}

// ─── Exercise list ───────────────────────────────────────────────────────────

export interface ExerciseUse {
  exerciseId: string
  sessions: number
  lastDate: LocalDate
}

/** Every exercise you've logged, most recently trained first. */
export function exercisesUsed(workouts: readonly Workout[]): ExerciseUse[] {
  const byId = new Map<string, ExerciseUse>()
  for (const w of workouts) {
    if (w.type !== 'gym') continue
    for (const id of new Set(w.entries.filter((e) => e.sets.some((s) => s.reps > 0)).map((e) => e.exerciseId))) {
      const u = byId.get(id)
      if (!u) byId.set(id, { exerciseId: id, sessions: 1, lastDate: w.date })
      else {
        u.sessions += 1
        if (w.date > u.lastDate) u.lastDate = w.date
      }
    }
  }
  return [...byId.values()].sort((a, b) => b.lastDate.localeCompare(a.lastDate) || b.sessions - a.sessions)
}

// ─── Bodyweight ──────────────────────────────────────────────────────────────

export interface WeightPoint {
  date: LocalDate
  kg: number
  /** Average of the weigh-ins in the 7 days ending on this one. */
  avg: number
}

const round1 = (n: number): number => Math.round(n * 10) / 10

export function weightTrend(weighIns: readonly WeighIn[], windowDays = 7): WeightPoint[] {
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date))
  return sorted.map((w) => {
    const from = addDays(w.date, -(windowDays - 1))
    const window = sorted.filter((x) => x.date >= from && x.date <= w.date)
    return { date: w.date, kg: w.kg, avg: round1(window.reduce((sum, x) => sum + x.kg, 0) / window.length) }
  })
}

/**
 * Change in the 7-day average over roughly `days`: today's average against the
 * average on the last weigh-in at least that long ago (or the first weigh-in,
 * once there are at least two weeks of data).
 */
export function weightChange(points: readonly WeightPoint[], days = 30): { delta: number; since: LocalDate } | null {
  const last = points.at(-1)
  if (!last) return null
  const cutoff = addDays(last.date, -days)
  const before = [...points].reverse().find((p) => p.date <= cutoff)
  const first = points[0]
  const base = before ?? (first && daysBetween(first.date, last.date) >= 14 ? first : null)
  if (!base || base === last) return null
  return { delta: round1(last.avg - base.avg), since: base.date }
}
