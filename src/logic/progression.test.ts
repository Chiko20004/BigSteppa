import { describe, expect, it } from 'vitest'
import type { ExerciseEntry, GymWorkout, WorkSet } from '../model/types'
import {
  compareSessions,
  estimated1RM,
  exerciseIdsOf,
  progressionSeries,
  summarize,
} from './progression'

const set = (kg: number, reps: number, warmup = false): WorkSet => ({ kg, reps, warmup })
const entry = (exerciseId: string, sets: WorkSet[]): ExerciseEntry => ({
  exerciseId,
  sets,
  note: null,
})

function gym(id: string, date: string, entries: ExerciseEntry[], startedAt = 0): GymWorkout {
  return {
    id,
    type: 'gym',
    date,
    startedAt,
    durationMin: 60,
    notes: null,
    updatedAt: 0,
    exerciseIds: exerciseIdsOf(entries),
    entries,
  }
}

describe('estimated1RM', () => {
  it('uses the Epley formula', () => {
    expect(estimated1RM(100, 1)).toBe(100)
    expect(estimated1RM(100, 5)).toBe(116.7)
    expect(estimated1RM(80, 10)).toBe(106.7)
  })

  it('is 0 without load or reps', () => {
    expect(estimated1RM(0, 12)).toBe(0)
    expect(estimated1RM(100, 0)).toBe(0)
  })
})

describe('summarize', () => {
  it('ignores warmups for best set, volume and reps', () => {
    const w = gym('w1', '2026-11-23', [
      entry('bench-press', [set(60, 10, true), set(80, 8), set(85, 6), set(80, 7)]),
    ])
    const s = summarize(w, 'bench-press')!
    expect(s.sets).toHaveLength(3)
    expect(s.bestSet).toEqual(set(85, 6))
    expect(s.topKg).toBe(85)
    expect(s.totalReps).toBe(21)
    expect(s.volumeKg).toBe(80 * 8 + 85 * 6 + 80 * 7)
  })

  it('ranks bodyweight sets by reps', () => {
    const w = gym('w1', '2026-11-23', [entry('pull-up', [set(0, 8), set(0, 11), set(0, 9)])])
    expect(summarize(w, 'pull-up')!.bestSet).toEqual(set(0, 11))
  })

  it('merges an exercise logged twice in one session', () => {
    const w = gym('w1', '2026-11-23', [
      entry('lateral-raise', [set(10, 12)]),
      entry('bench-press', [set(80, 8)]),
      entry('lateral-raise', [set(12, 10)]),
    ])
    expect(summarize(w, 'lateral-raise')!.sets).toEqual([set(10, 12), set(12, 10)])
  })

  it('returns null when the exercise was not done', () => {
    expect(summarize(gym('w1', '2026-11-23', [entry('bench-press', [set(80, 8)])]), 'squat')).toBe(
      null,
    )
  })
})

describe('compareSessions', () => {
  const older = gym('a', '2026-11-16', [entry('bench-press', [set(60, 10, true), set(80, 8), set(80, 6)])])
  const newer = gym('b', '2026-11-23', [
    entry('bench-press', [set(60, 10, true), set(82.5, 8), set(82.5, 7), set(80, 6)]),
  ])

  it('puts the earlier session first whatever the argument order', () => {
    const c = compareSessions(newer, older, 'bench-press')!
    expect(c.before.workoutId).toBe('a')
    expect(c.after.workoutId).toBe('b')
  })

  it('pairs sets side by side, without warmups, padding the shorter session', () => {
    const c = compareSessions(older, newer, 'bench-press')!
    expect(c.pairs).toEqual([
      { setNumber: 1, before: set(80, 8), after: set(82.5, 8) },
      { setNumber: 2, before: set(80, 6), after: set(82.5, 7) },
      { setNumber: 3, before: null, after: set(80, 6) },
    ])
  })

  it('reports the change as after minus before', () => {
    const c = compareSessions(older, newer, 'bench-press')!
    expect(c.change.topKg).toBe(2.5)
    expect(c.change.totalReps).toBe(21 - 14)
    // 104.5 (82.5 × 8) − 101.3 (80 × 8)
    expect(c.change.estimated1RM).toBe(3.2)
  })

  it('orders same-day sessions by start time', () => {
    const morning = gym('m', '2026-11-23', [entry('bench-press', [set(80, 5)])], 1000)
    const evening = gym('e', '2026-11-23', [entry('bench-press', [set(80, 6)])], 2000)
    expect(compareSessions(evening, morning, 'bench-press')!.before.workoutId).toBe('m')
  })

  it('returns null if either session lacks the exercise', () => {
    const legDay = gym('c', '2026-11-25', [entry('back-squat', [set(100, 5)])])
    expect(compareSessions(older, legDay, 'bench-press')).toBe(null)
  })
})

describe('progressionSeries', () => {
  it('is oldest first and skips sessions without working sets', () => {
    const series = progressionSeries(
      [
        gym('w3', '2026-11-23', [entry('bench-press', [set(85, 5)])]),
        gym('w1', '2026-11-09', [entry('bench-press', [set(80, 5)])]),
        gym('w2', '2026-11-16', [entry('bench-press', [set(40, 10, true)])]),
        gym('w4', '2026-11-20', [entry('back-squat', [set(100, 5)])]),
      ],
      'bench-press',
    )
    expect(series.map((s) => s.workoutId)).toEqual(['w1', 'w3'])
  })
})

describe('exerciseIdsOf', () => {
  it('keeps order and removes duplicates', () => {
    expect(
      exerciseIdsOf([entry('a', []), entry('b', []), entry('a', []), entry('c', [])]),
    ).toEqual(['a', 'b', 'c'])
  })
})
