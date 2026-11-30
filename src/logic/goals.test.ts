import { describe, expect, it } from 'vitest'
import { normalizeSettings, type BodyProfile } from '../model/types'
import { resolveGoals, suggestGoals } from './goals'

const body: BodyProfile = {
  sex: 'male',
  birthYear: 1996,
  heightCm: 180,
  activity: 'moderate',
  direction: 'maintain',
}

describe('suggestGoals', () => {
  it('uses Mifflin-St Jeor times the activity level', () => {
    // 10 × 80 + 6.25 × 180 − 5 × 30 + 5 = 1780; × 1.55 = 2759
    const s = suggestGoals(body, 80, 2026)
    expect(s.bmr).toBe(1780)
    expect(s.maintenance).toBe(2760)
    expect(s.calories).toBe(2760)
  })

  it('adjusts for the goal', () => {
    expect(suggestGoals({ ...body, direction: 'lose' }, 80, 2026).calories).toBe(2260)
    expect(suggestGoals({ ...body, direction: 'gain' }, 80, 2026).calories).toBe(3010)
  })

  it('sets protein at 1.8 g per kg, rounded to 5 g', () => {
    expect(suggestGoals(body, 80, 2026).proteinG).toBe(145)
  })

  it('never suggests eating below resting burn', () => {
    const small: BodyProfile = {
      sex: 'female',
      birthYear: 1966,
      heightCm: 150,
      activity: 'sedentary',
      direction: 'lose',
    }
    // BMR 926.5; maintenance 1112; minus 500 would be 612
    expect(suggestGoals(small, 45, 2026).calories).toBe(930)
  })
})

describe('resolveGoals', () => {
  const settings = normalizeSettings({ body })

  it('uses the calculator when no manual goal is set', () => {
    const g = resolveGoals(settings, 80, 2026)
    expect(g.calories).toEqual({ value: 2760, source: 'calculated' })
    expect(g.proteinG).toEqual({ value: 145, source: 'calculated' })
  })

  it('lets your own numbers win, one goal at a time', () => {
    const g = resolveGoals({ ...settings, manualCalorieGoal: 2500 }, 80, 2026)
    expect(g.calories).toEqual({ value: 2500, source: 'manual' })
    expect(g.proteinG?.source).toBe('calculated')
    expect(g.suggestion?.calories).toBe(2760)
  })

  it('has no calculated goals without a profile or a weigh-in', () => {
    expect(resolveGoals(settings, null, 2026).calories).toBe(null)
    expect(resolveGoals(normalizeSettings({}), 80, 2026).calories).toBe(null)
  })
})

describe('normalizeSettings', () => {
  it('fills in fields missing from older documents', () => {
    const s = normalizeSettings({ seededExercisesVersion: 1 } as never)
    expect(s.trackedExerciseIds).toEqual([])
    expect(s.body).toBe(null)
    expect(s.manualCalorieGoal).toBe(null)
    expect(s.seededExercisesVersion).toBe(1)
  })
})
