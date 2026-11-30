import { describe, expect, it } from 'vitest'
import type { GymWorkout, WorkSet } from '../model/types'
import { bestsBefore, findPRs, prLabel, strongestPerExercise, workoutStats } from './prs'
import { dayStreak, weeklyStreak } from './streaks'

const s = (kg: number, reps: number, warmup = false): WorkSet => ({ kg, reps, warmup })
const gym = (id: string, date: string, exerciseId: string, sets: WorkSet[], startedAt = 0): GymWorkout => ({
  id,
  type: 'gym',
  date,
  startedAt,
  durationMin: 60,
  notes: null,
  updatedAt: 0,
  exerciseIds: [exerciseId],
  entries: [{ exerciseId, sets, note: null }],
})

const history = [
  gym('a', '2026-11-16', 'bench-press', [s(100, 1, true), s(80, 8), s(82.5, 6)]),
  gym('b', '2026-11-23', 'bench-press', [s(80, 9)]),
  gym('later', '2026-12-07', 'bench-press', [s(120, 5)]),
]
const now = { id: 'now', date: '2026-11-30', startedAt: 0 }

describe('bestsBefore', () => {
  it('uses only earlier sessions and ignores warmups', () => {
    expect(bestsBefore(history, 'bench-press', now)).toEqual({
      kg: 82.5,
      e1rm: 104, // 80 × 9
      bodyweightReps: 0,
      sessions: 2,
    })
  })
})

describe('findPRs', () => {
  const bests = bestsBefore(history, 'bench-press', now)

  it('flags heavier weight and better estimated 1RM', () => {
    const prs = findPRs([s(60, 10, true), s(85, 5), s(80, 10)], bests)
    expect(prs.get(0)).toBeUndefined() // warmup
    expect(prs.get(1)).toEqual(['weight']) // 85 > 82.5, but 99.2 < 104
    expect(prs.get(2)).toEqual(['e1rm']) // 106.7 > 104
  })

  it('needs each set to beat earlier sets today too', () => {
    const prs = findPRs([s(85, 5), s(85, 5)], bests)
    expect(prs.has(0)).toBe(true)
    expect(prs.has(1)).toBe(false)
  })

  it('counts reps for bodyweight moves', () => {
    const pullups = bestsBefore([gym('p', '2026-11-20', 'pull-up', [s(0, 9), s(0, 7)])], 'pull-up', now)
    expect(findPRs([s(0, 10), s(0, 8)], pullups)).toEqual(new Map([[0, ['reps']]]))
  })

  it('never flags a first session', () => {
    expect(findPRs([s(100, 5)], bestsBefore([], 'bench-press', now)).size).toBe(0)
  })
})

describe('summary helpers', () => {
  it('names records without breaking 1RM', () => {
    expect(prLabel(['weight', 'e1rm'])).toBe('Heaviest ever and best est. 1RM')
    expect(prLabel(['e1rm'])).toBe('Best est. 1RM')
  })

  it('keeps the strongest record per exercise', () => {
    const hits = [
      { exerciseId: 'bench-press', set: s(85, 5), kinds: ['weight' as const] },
      { exerciseId: 'bench-press', set: s(87.5, 4), kinds: ['weight' as const] },
      { exerciseId: 'pull-up', set: s(0, 12), kinds: ['reps' as const] },
    ]
    expect(strongestPerExercise(hits).map((h) => h.set)).toEqual([s(87.5, 4), s(0, 12)])
  })

  it('counts working sets and volume', () => {
    expect(
      workoutStats([
        { exerciseId: 'a', sets: [s(60, 10, true), s(80, 8), s(80, 0)], note: null },
        { exerciseId: 'b', sets: [s(0, 0)], note: null },
      ]),
    ).toEqual({ exercises: 1, sets: 1, volumeKg: 640 })
  })
})

describe('weeklyStreak', () => {
  // Weeks start on Mondays: 9, 16, 23 and 30 Nov 2026.
  const dates = ['2026-11-10', '2026-11-12', '2026-11-14', '2026-11-17', '2026-11-19', '2026-11-21', '2026-11-24', '2026-11-26', '2026-11-28', '2026-11-30']

  it('counts full weeks in a row, and this week only once it is hit', () => {
    expect(weeklyStreak(dates, '2026-11-30', 3)).toEqual({ thisWeek: 1, hitThisWeek: false, weeks: 3 })
    expect(weeklyStreak([...dates, '2026-12-01', '2026-12-02'], '2026-12-02', 3)).toEqual({
      thisWeek: 3,
      hitThisWeek: true,
      weeks: 4,
    })
  })

  it('breaks on a missed week', () => {
    expect(weeklyStreak(['2026-11-10', '2026-11-12', '2026-11-14', '2026-11-24'], '2026-11-30', 3).weeks).toBe(0)
  })
})

describe('dayStreak', () => {
  const met = new Set(['2026-11-27', '2026-11-28', '2026-11-29'])

  it('counts back from yesterday while today is still open', () => {
    expect(dayStreak(met, '2026-11-30')).toBe(3)
    expect(dayStreak(new Set([...met, '2026-11-30']), '2026-11-30')).toBe(4)
  })

  it('is 0 after a missed day', () => {
    expect(dayStreak(met, '2026-12-01')).toBe(0)
  })
})
