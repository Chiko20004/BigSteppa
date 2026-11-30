import { describe, expect, it } from 'vitest'
import type { DayLog, SportWorkout, WeighIn } from '../model/types'
import { backupFileName, backupSummary, buildBackup } from './backup'

const run = (id: string, date: string): SportWorkout => ({
  id,
  type: 'sport',
  date,
  startedAt: 0,
  durationMin: 30,
  notes: null,
  updatedAt: 0,
  activity: 'Running',
  distanceKm: 5,
})
const day = (date: string, entries: number): DayLog => ({
  date,
  updatedAt: 0,
  entries: Object.fromEntries(
    Array.from({ length: entries }, (_, i) => [
      `e${i}`,
      { id: `e${i}`, foodId: null, name: 'x', grams: null, loggedAt: 0, source: 'manual', kcal: 1, proteinG: 0, carbsG: null, fatG: null },
    ]),
  ),
})
const weigh = (date: string): WeighIn => ({ date, kg: 78, loggedAt: 0 })

describe('buildBackup', () => {
  const b = buildBackup(
    {
      settings: null,
      exercises: [],
      workouts: [run('b', '2026-11-30'), run('a', '2026-11-02')],
      foods: [],
      days: [day('2026-11-30', 2), day('2026-11-29', 0)],
      weighIns: [weigh('2026-11-30'), weigh('2026-11-01')],
    },
    new Date('2026-11-30T15:00:00Z'),
  )

  it('labels the file and sorts everything by date', () => {
    expect(b.app).toBe('BigSteppa')
    expect(b.formatVersion).toBe(1)
    expect(b.exportedAt).toBe('2026-11-30T15:00:00.000Z')
    expect(b.workouts.map((w) => w.id)).toEqual(['a', 'b'])
    expect(b.weighIns.map((w) => w.date)).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('summarises what is inside, counting only days with food', () => {
    expect(backupSummary(b)).toBe('2 workouts, 1 day of food, 2 weigh-ins, 0 saved foods')
  })

  it('names the file by date', () => {
    expect(backupFileName('2026-11-30')).toBe('bigsteppa-backup-2026-11-30.json')
  })
})
