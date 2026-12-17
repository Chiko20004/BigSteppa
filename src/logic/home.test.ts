import { describe, expect, it } from 'vitest'
import { builtInsToSeed } from '../data/builtInExercises'
import type { Exercise, GymWorkout, SportWorkout } from '../model/types'
import { groupByWeek, liftChange, relativeDay, sessionLabel, weekLabel, weekOf } from './home'
import type { ExerciseSummary } from './progression'

describe('relativeDay', () => {
  it('reads like speech', () => {
    expect(relativeDay('2026-11-30', '2026-11-30')).toBe('today')
    expect(relativeDay('2026-11-29', '2026-11-30')).toBe('yesterday')
    expect(relativeDay('2026-11-27', '2026-11-30')).toBe('3 days ago')
    expect(relativeDay('2026-12-01', '2026-11-30')).toBe('tomorrow')
  })
})

describe('weekOf', () => {
  it('runs Monday to Sunday', () => {
    const week = weekOf('2026-12-02') // a Wednesday
    expect(week[0]).toBe('2026-11-30')
    expect(week[6]).toBe('2026-12-06')
    expect(week).toHaveLength(7)
  })

  it('keeps Sunday in the week that started on Monday', () => {
    expect(weekOf('2026-12-06')[0]).toBe('2026-11-30')
    expect(weekOf('2026-11-30')[0]).toBe('2026-11-30')
  })
})

describe('sessionLabel', () => {
  const exercises = new Map<string, Exercise>(builtInsToSeed(0, 0).map((e) => [e.id, e]))
  const gym = (exerciseIds: string[]): GymWorkout => ({
    id: 'w',
    type: 'gym',
    date: '2026-11-30',
    startedAt: 0,
    durationMin: null,
    notes: null,
    updatedAt: 0,
    exerciseIds,
    entries: [],
  })

  it('names a session after its two main muscle groups', () => {
    expect(
      sessionLabel(
        gym(['bench-press', 'incline-dumbbell-press', 'triceps-pushdown', 'lateral-raise', 'skull-crusher']),
        exercises,
      ),
    ).toBe('Chest and triceps')
  })

  it('handles a single group and unknown exercises', () => {
    expect(sessionLabel(gym(['back-squat']), exercises)).toBe('Quads')
    expect(sessionLabel(gym(['deleted-exercise']), exercises)).toBe('Gym session')
  })

  it('uses the activity for sport', () => {
    const run: SportWorkout = {
      id: 's',
      type: 'sport',
      date: '2026-11-30',
      startedAt: 0,
      durationMin: 40,
      notes: null,
      updatedAt: 0,
      activity: 'Running',
      distanceKm: 7,
    }
    expect(sessionLabel(run, exercises)).toBe('Running')
  })
})

describe('liftChange', () => {
  const summary = (kg: number, reps: number): ExerciseSummary => ({
    workoutId: 'w',
    date: '2026-11-30',
    startedAt: 0,
    sets: [{ kg, reps, warmup: false }],
    bestSet: { kg, reps, warmup: false },
    topKg: kg,
    totalReps: reps,
    volumeKg: kg * reps,
    estimated1RM: 0,
  })

  it('reports weight when reps held or moved the same way', () => {
    expect(liftChange(summary(85, 6), summary(82.5, 6))).toEqual({ kind: 'kg', delta: 2.5 })
    expect(liftChange(summary(85, 7), summary(82.5, 6))).toEqual({ kind: 'kg', delta: 2.5 })
    expect(liftChange(summary(80, 8), summary(82.5, 8))).toEqual({ kind: 'kg', delta: -2.5 })
  })

  it('shows last time\'s set when weight and reps moved in opposite directions', () => {
    expect(liftChange(summary(85, 6), summary(80, 8))).toEqual({
      kind: 'tradeoff',
      previous: { kg: 80, reps: 8, warmup: false },
    })
    expect(liftChange(summary(80, 10), summary(85, 6)).kind).toBe('tradeoff')
  })

  it('falls back to reps at the same weight', () => {
    expect(liftChange(summary(85, 7), summary(85, 6))).toEqual({ kind: 'reps', delta: 1 })
    expect(liftChange(summary(85, 6), summary(85, 6))).toEqual({ kind: 'same' })
  })

  it('marks a first session', () => {
    expect(liftChange(summary(85, 6), null)).toEqual({ kind: 'first' })
  })
})

describe('weekLabel', () => {
  // Thursday 17 December 2026.
  const today = '2026-12-17'
  it('names this week and last week, then the Monday', () => {
    expect(weekLabel('2026-12-14', today)).toBe('This week')
    expect(weekLabel('2026-12-20', today)).toBe('This week')
    expect(weekLabel('2026-12-13', today)).toBe('Last week')
    expect(weekLabel('2026-12-07', today)).toBe('Last week')
    expect(weekLabel('2026-12-06', today)).toBe('Week of 30 Nov')
  })

  it('groups newest-first sessions by week', () => {
    const groups = groupByWeek([{ date: '2026-12-16' }, { date: '2026-12-14' }, { date: '2026-12-09' }], today)
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ['This week', 2],
      ['Last week', 1],
    ])
  })
})
