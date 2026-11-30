import { describe, expect, it } from 'vitest'
import { parseGoalsForm, parseNumber, type GoalsForm } from './goalsForm'

const empty: GoalsForm = {
  sex: '',
  birthYear: '',
  heightCm: '',
  weightKg: '',
  activity: '',
  direction: '',
  manualCalories: '',
  manualProtein: '',
}

const full: GoalsForm = {
  ...empty,
  sex: 'male',
  birthYear: '2004',
  heightCm: '178',
  weightKg: '76,4',
  activity: 'moderate',
  direction: 'gain',
}

describe('parseNumber', () => {
  it('accepts a decimal comma or point', () => {
    expect(parseNumber('82,5')).toBe(82.5)
    expect(parseNumber(' 82.5 ')).toBe(82.5)
    expect(parseNumber('')).toBe(null)
    expect(parseNumber('8o')).toBe('invalid')
    expect(parseNumber('-5')).toBe('invalid')
  })
})

describe('parseGoalsForm', () => {
  it('builds a body profile when every field is filled', () => {
    const r = parseGoalsForm(full, 2026)
    expect(r.ok && r.value.body).toEqual({
      sex: 'male',
      birthYear: 2004,
      heightCm: 178,
      activity: 'moderate',
      direction: 'gain',
    })
    expect(r.ok && r.value.weightKg).toBe(76.4)
  })

  it('allows manual goals with no body profile at all', () => {
    const r = parseGoalsForm({ ...empty, manualCalories: '2500', manualProtein: '150' }, 2026)
    expect(r).toEqual({
      ok: true,
      value: { body: null, weightKg: null, manualCalorieGoal: 2500, manualProteinGoalG: 150 },
    })
  })

  it('rejects a half-filled profile', () => {
    const r = parseGoalsForm({ ...empty, sex: 'male', heightCm: '178' }, 2026)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors.body).toBeTruthy()
  })

  it('rejects numbers out of range, with a message per field', () => {
    const r = parseGoalsForm({ ...full, heightCm: '17.8', manualCalories: '25000', birthYear: '2020' }, 2026)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(['birthYear', 'heightCm', 'manualCalories'])
    }
  })

  it('requires whole numbers for calories', () => {
    expect(parseGoalsForm({ ...empty, manualCalories: '2500.5' }, 2026).ok).toBe(false)
  })
})
