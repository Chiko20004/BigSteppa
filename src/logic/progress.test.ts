import { describe, expect, it } from 'vitest'
import type { GymWorkout, WeighIn, WorkSet } from '../model/types'
import {
  defaultMetric,
  exercisesUsed,
  metricValue,
  personalRecords,
  prSessions,
  weightChange,
  weightTrend,
} from './progress'
import { progressionSeries } from './progression'

const s = (kg: number, reps: number, warmup = false): WorkSet => ({ kg, reps, warmup })
const gym = (id: string, date: string, entries: [string, WorkSet[]][]): GymWorkout => ({
  id,
  type: 'gym',
  date,
  startedAt: 0,
  durationMin: 60,
  notes: null,
  updatedAt: 0,
  exerciseIds: entries.map((e) => e[0]),
  entries: entries.map(([exerciseId, sets]) => ({ exerciseId, sets, note: null })),
})

const bench = progressionSeries(
  [
    gym('w1', '2026-11-02', [['bench-press', [s(60, 10, true), s(80, 8), s(80, 6)]]]),
    gym('w2', '2026-11-09', [['bench-press', [s(82.5, 6), s(80, 8)]]]),
    gym('w3', '2026-11-16', [['bench-press', [s(77.5, 10)]]]),
    gym('w4', '2026-11-23', [['bench-press', [s(85, 5), s(80, 9)]]]),
  ],
  'bench-press',
)

describe('metrics', () => {
  it('reads each metric from a session', () => {
    const first = bench[0]!
    expect(metricValue(first, 'e1rm')).toBe(101.3)
    expect(metricValue(first, 'top')).toBe(80)
    expect(metricValue(first, 'volume')).toBe(80 * 8 + 80 * 6)
    expect(metricValue(first, 'reps')).toBe(8)
  })

  it('defaults to reps for bodyweight moves', () => {
    const pullups = progressionSeries([gym('p', '2026-11-02', [['pull-up', [s(0, 9)]]])], 'pull-up')
    expect(defaultMetric(pullups)).toBe('reps')
    expect(defaultMetric(bench)).toBe('e1rm')
  })
})

describe('personalRecords', () => {
  it('finds each record and ignores warmups', () => {
    const r = personalRecords(bench)
    expect(r.heaviest).toEqual({ set: s(85, 5), date: '2026-11-23' })
    expect(r.best1RM?.set).toEqual(s(80, 9)) // 104 beats 85 × 5 = 99.2
    expect(r.mostReps).toEqual({ set: s(77.5, 10), date: '2026-11-16' })
    expect(r.bestVolume).toEqual({ value: 85 * 5 + 80 * 9, date: '2026-11-23' })
  })

  it('is empty with no sessions', () => {
    expect(personalRecords([])).toEqual({ heaviest: null, best1RM: null, mostReps: null, bestVolume: null })
  })
})

describe('prSessions', () => {
  it('marks sessions that beat every earlier one, never the first', () => {
    expect([...prSessions(bench, 'top')]).toEqual(['w2', 'w4'])
    expect([...prSessions(bench, 'reps')]).toEqual(['w3'])
  })
})

describe('exercisesUsed', () => {
  it('counts sessions per exercise, newest first, ignoring empty entries', () => {
    const used = exercisesUsed([
      gym('a', '2026-11-20', [['bench-press', [s(80, 8)]], ['dips', [s(0, 0)]]]),
      gym('b', '2026-11-25', [['back-squat', [s(100, 5)]]]),
      gym('c', '2026-11-27', [['bench-press', [s(82.5, 8)]], ['bench-press', [s(60, 12)]]]),
    ])
    expect(used).toEqual([
      { exerciseId: 'bench-press', sessions: 2, lastDate: '2026-11-27' },
      { exerciseId: 'back-squat', sessions: 1, lastDate: '2026-11-25' },
    ])
  })
})

describe('weight', () => {
  const w = (date: string, kg: number): WeighIn => ({ date, kg, loggedAt: 0 })

  it('averages the weigh-ins in the last 7 days', () => {
    const t = weightTrend([w('2026-11-03', 77), w('2026-11-01', 76), w('2026-11-07', 78), w('2026-11-08', 75)])
    expect(t.map((p) => p.avg)).toEqual([76, 76.5, 77, 76.7]) // the 1st drops out of the 8th's window
  })

  it('reports the change in the average over about a month', () => {
    const points = weightTrend([w('2026-10-01', 80), w('2026-10-25', 79), w('2026-11-28', 78)])
    expect(weightChange(points)).toEqual({ delta: -1, since: '2026-10-25' })
  })

  it('needs two weeks of data before showing a change', () => {
    expect(weightChange(weightTrend([w('2026-11-20', 80), w('2026-11-28', 79)]))).toBe(null)
    expect(weightChange(weightTrend([w('2026-11-10', 80), w('2026-11-28', 79)]))).toEqual({
      delta: -1,
      since: '2026-11-10',
    })
    expect(weightChange([])).toBe(null)
  })
})
