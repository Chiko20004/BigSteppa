import { describe, expect, it } from 'vitest'
import type { GymWorkout, WorkSet } from '../model/types'
import {
  elapsedClock,
  EMPTY_SET,
  entriesFromDrafts,
  fillFromHint,
  hintFor,
  isLogged,
  setLabels,
  formatDuration,
  minutesSince,
  nextSet,
  parseSportForm,
  previousSets,
  setFromDraft,
  startingSets,
  withoutEmpty,
} from './workoutEditor'

const s = (kg: number, reps: number, warmup = false): WorkSet => ({ kg, reps, warmup })
const gym = (id: string, date: string, startedAt: number, sets: WorkSet[]): GymWorkout => ({
  id,
  type: 'gym',
  date,
  startedAt,
  durationMin: 60,
  notes: null,
  updatedAt: 0,
  exerciseIds: ['bench-press'],
  entries: [{ exerciseId: 'bench-press', sets, note: null }],
})

describe('setFromDraft', () => {
  it('reads a decimal comma and treats empty as 0', () => {
    expect(setFromDraft({ kg: '82,5', reps: '8', warmup: false })).toEqual(s(82.5, 8))
    expect(setFromDraft({ kg: '', reps: '12', warmup: false })).toEqual(s(0, 12))
    expect(setFromDraft({ kg: '60', reps: '', warmup: true })).toEqual(s(60, 0, true))
  })
})

describe('nextSet', () => {
  it('adds an empty row, keeping last time\'s warmup flag', () => {
    expect(nextSet([EMPTY_SET], [s(60, 10, true), s(80, 8)])).toEqual(EMPTY_SET)
    expect(nextSet([], [s(60, 10, true)])).toEqual({ ...EMPTY_SET, warmup: true })
    expect(nextSet([], [])).toEqual(EMPTY_SET)
  })
})

describe('startingSets', () => {
  it('makes one empty row per set last time, or one row', () => {
    expect(startingSets([s(60, 10, true), s(80, 8)])).toEqual([{ ...EMPTY_SET, warmup: true }, EMPTY_SET])
    expect(startingSets([])).toEqual([EMPTY_SET])
  })
})

describe('hintFor', () => {
  const previous = [s(60, 10, true), s(80, 8)]

  it('uses the same set from last time', () => {
    expect(hintFor(1, [EMPTY_SET, EMPTY_SET], previous)).toEqual(s(80, 8))
  })

  it('falls back to the nearest logged row above', () => {
    const current = [EMPTY_SET, { kg: '82.5', reps: '7', warmup: false }, EMPTY_SET]
    expect(hintFor(2, current, previous)).toEqual(s(82.5, 7))
    expect(hintFor(0, [EMPTY_SET], [])).toBe(null)
  })
})

describe('fillFromHint', () => {
  it('fills only empty fields', () => {
    expect(fillFromHint(EMPTY_SET, s(80, 8))).toEqual({ kg: '80', reps: '8', warmup: false })
    expect(fillFromHint({ kg: '82.5', reps: '', warmup: false }, s(80, 8))).toEqual({
      kg: '82.5',
      reps: '8',
      warmup: false,
    })
    expect(fillFromHint(EMPTY_SET, s(0, 12))).toEqual({ kg: '', reps: '12', warmup: false })
    expect(fillFromHint(EMPTY_SET, null)).toEqual(EMPTY_SET)
  })

  it('counts a row as logged once it has reps', () => {
    expect(isLogged(fillFromHint(EMPTY_SET, s(80, 8)))).toBe(true)
    expect(isLogged({ kg: '80', reps: '', warmup: false })).toBe(false)
  })
})

describe('previousSets', () => {
  const history = [
    gym('old', '2026-11-20', 0, [s(77.5, 8)]),
    gym('last', '2026-11-27', 0, [s(60, 10, true), s(80, 8)]),
    gym('now', '2026-12-01', 0, [s(82.5, 8)]),
  ]

  it('finds the most recent earlier session with the exercise', () => {
    expect(previousSets(history, 'bench-press', { id: 'now', date: '2026-12-01', startedAt: 0 })).toEqual([
      s(60, 10, true),
      s(80, 8),
    ])
  })

  it('looks before the session being edited, not just the newest', () => {
    expect(previousSets(history, 'bench-press', { id: 'last', date: '2026-11-27', startedAt: 0 })).toEqual([
      s(77.5, 8),
    ])
  })

  it('returns nothing for a first time', () => {
    expect(previousSets(history, 'back-squat', { id: 'now', date: '2026-12-01', startedAt: 0 })).toEqual([])
  })
})

describe('withoutEmpty', () => {
  it('drops rows without reps and exercises left with no sets', () => {
    const entries = entriesFromDrafts([
      {
        key: 'a',
        exerciseId: 'bench-press',
        sets: [{ kg: '80', reps: '8', warmup: false }, EMPTY_SET, { kg: '80', reps: '', warmup: false }],
      },
      { key: 'b', exerciseId: 'dips', sets: [EMPTY_SET] },
    ])
    expect(withoutEmpty(entries)).toEqual([{ exerciseId: 'bench-press', sets: [s(80, 8)], note: null }])
  })
})

describe('durations', () => {
  it('rounds to whole minutes, at least 1', () => {
    expect(minutesSince(0, 31.6 * 60_000)).toBe(32)
    expect(minutesSince(0, 10_000)).toBe(1)
  })

  it('formats hours', () => {
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(65)).toBe('1 h 05')
  })
})

describe('parseSportForm', () => {
  const form = { activity: '  Football ', date: '2026-11-30', durationMin: '90', distanceKm: '', notes: '' }

  it('accepts a complete session', () => {
    expect(parseSportForm(form, '2026-11-30')).toEqual({
      ok: true,
      value: { activity: 'Football', date: '2026-11-30', durationMin: 90, distanceKm: null, notes: null },
    })
  })

  it('reads distance with a comma', () => {
    const r = parseSportForm({ ...form, activity: 'Running', durationMin: '35', distanceKm: '6,4' }, '2026-11-30')
    expect(r.ok && r.value.distanceKm).toBe(6.4)
  })

  it('explains what is missing or wrong', () => {
    const r = parseSportForm({ activity: '', date: '2026-12-25', durationMin: '', distanceKm: 'far', notes: '' }, '2026-11-30')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['activity', 'date', 'distanceKm', 'durationMin'])
  })
})

describe('setLabels', () => {
  it('numbers working sets and marks warmups', () => {
    expect(setLabels([{ ...EMPTY_SET, warmup: true }, EMPTY_SET, { ...EMPTY_SET, warmup: true }, EMPTY_SET])).toEqual([
      'W',
      '1',
      'W',
      '2',
    ])
  })
})

describe('elapsedClock', () => {
  it('reads like a stopwatch', () => {
    expect(elapsedClock(0, 249_000)).toBe('4:09')
    expect(elapsedClock(0, 38 * 60_000 + 12_000)).toBe('38:12')
    expect(elapsedClock(0, 3_725_000)).toBe('1:02:05')
    expect(elapsedClock(5000, 0)).toBe('0:00')
  })
})
