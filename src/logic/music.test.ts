import { describe, expect, it } from 'vitest'
import { BUILT_IN_EXERCISES } from '../data/builtInExercises'
import type { Exercise, GymWorkout, SportWorkout, WorkSet } from '../model/types'
import { coverKind, newlyCertified, nextRelease, plaques, releaseNumbers, setlists, suggestSet } from './music'

const exercisesById = new Map<string, Exercise>(
  BUILT_IN_EXERCISES.map((e) => [
    e.id,
    { ...e, custom: false, archived: false, restSeconds: null, createdAt: 0, updatedAt: 0 } as Exercise,
  ]),
)

const S = (kg: number, reps: number, warmup = false): WorkSet => ({ kg, reps, warmup })

let n = 0
const gym = (date: string, ids: string[], sets: WorkSet[] = [S(100, 5)], durationMin: number | null = 60): GymWorkout => ({
  type: 'gym',
  id: `g${++n}`,
  date,
  startedAt: n,
  durationMin,
  notes: null,
  updatedAt: 0,
  exerciseIds: ids,
  entries: ids.map((exerciseId) => ({ exerciseId, sets, note: null })),
})
const sport = (date: string): SportWorkout => ({
  type: 'sport',
  id: `s${++n}`,
  date,
  startedAt: n,
  durationMin: 90,
  notes: null,
  updatedAt: 0,
  activity: 'Football',
  distanceKm: null,
})

describe('covers', () => {
  it('picks the cover from what the session trained', () => {
    expect(coverKind(gym('2026-12-01', ['bench-press', 'lateral-raise']), exercisesById)).toBe('push')
    expect(coverKind(gym('2026-12-01', ['deadlift', 'pull-up', 'hammer-curl']), exercisesById)).toBe('pull')
    expect(coverKind(gym('2026-12-01', ['back-squat', 'leg-extension', 'bench-press']), exercisesById)).toBe('legs')
    expect(coverKind(sport('2026-12-01'), exercisesById)).toBe('sport')
  })
})

describe('release numbers', () => {
  it('numbers finished sessions in order, first is Vol. 1', () => {
    const a = gym('2026-12-03', ['bench-press'])
    const b = sport('2026-12-01')
    const live = gym('2026-12-04', ['bench-press'], [], null)
    const vols = releaseNumbers([a, live, b])
    expect(vols.get(b.id)).toBe(1)
    expect(vols.get(a.id)).toBe(2)
    expect(vols.has(live.id)).toBe(false)
    expect(nextRelease([a, live, b])).toBe(3)
  })
})

describe('suggestSet', () => {
  const last = [S(60, 10, true), S(90, 8), S(90, 7), S(85, 8)]

  it('goes up a step when every set got within a rep of the first', () => {
    expect(suggestSet(last, 1, 'barbell')).toEqual({ kg: 92.5, reps: 8, warmup: false, up: true })
    expect(suggestSet(last, 3, 'barbell')).toEqual({ kg: 87.5, reps: 8, warmup: false, up: true })
  })

  it('keeps warmups as they were', () => {
    expect(suggestSet(last, 0, 'barbell')).toEqual({ kg: 60, reps: 10, warmup: true, up: false })
  })

  it('stays put when reps fell off', () => {
    expect(suggestSet([S(90, 8), S(90, 5)], 0, 'barbell')).toEqual({ kg: 90, reps: 8, warmup: false, up: false })
  })

  it('uses 2 kg for dumbbells and adds a rep with no weight', () => {
    expect(suggestSet([S(28, 10), S(28, 9)], 0, 'dumbbell')?.kg).toBe(30)
    expect(suggestSet([S(0, 10), S(0, 9)], 0, 'bodyweight')).toEqual({ kg: 0, reps: 11, warmup: false, up: true })
  })

  it('repeats the last working set for extra sets, and has nothing the first time', () => {
    expect(suggestSet(last, 6, 'barbell')?.kg).toBe(87.5)
    expect(suggestSet([], 0, 'barbell')).toBe(null)
  })
})

describe('plaques', () => {
  it('certifies milestones once they are reached', () => {
    const sessions = Array.from({ length: 10 }, (_, i) => gym(`2026-11-${String(i + 10).padStart(2, '0')}`, ['bench-press'], [S(100, 5)]))
    const list = plaques(sessions, '2026-12-17', 3)
    expect(list.find((p) => p.id === 'sessions-10')?.have).toBe(10)
    expect(list.find((p) => p.id === 'bench-100')?.have).toBe(100)
    const before = plaques(sessions.slice(0, 9), '2026-12-17', 3)
    // The bench was already at 100 kg before, so only the 10th session is new.
    expect(newlyCertified(before, list).map((p) => p.id)).toEqual(['sessions-10'])
  })

  it('counts warmups out of the tonnes', () => {
    const w = gym('2026-12-01', ['back-squat'], [S(1000, 50, true), S(200, 10)])
    expect(plaques([w], '2026-12-17', 3).find((p) => p.id === 'tonnes-100')?.have).toBe(2)
  })
})

describe('setlists', () => {
  it('offers the latest of each day, next in the rotation first', () => {
    const push = gym('2026-12-07', ['bench-press', 'lateral-raise'])
    const pull = gym('2026-12-09', ['deadlift', 'pull-up'])
    const legs = gym('2026-12-11', ['back-squat', 'leg-extension'])
    const push2 = gym('2026-12-14', ['bench-press', 'lateral-raise'])
    const list = setlists([push, pull, legs, push2], exercisesById)
    expect(list[0]?.id).toBe(pull.id)
    expect(list.map((w) => w.id)).toContain(push2.id)
    expect(list.map((w) => w.id)).not.toContain(push.id)
  })
})
