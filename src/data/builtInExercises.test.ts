import { describe, expect, it } from 'vitest'
import { EQUIPMENT, MUSCLE_GROUPS, type Exercise } from '../model/types'
import {
  BUILT_IN_EXERCISES,
  BUILT_IN_EXERCISES_VERSION,
  builtInsToSeed,
  findDuplicateExercise,
  normalizeExerciseName,
  tidyExerciseName,
} from './builtInExercises'

describe('built-in exercise list', () => {
  it('has unique ids and names', () => {
    const ids = BUILT_IN_EXERCISES.map((e) => e.id)
    const names = BUILT_IN_EXERCISES.map((e) => normalizeExerciseName(e.name))
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(names).size).toBe(names.length)
  })

  it('uses url-safe ids and known categories', () => {
    for (const e of BUILT_IN_EXERCISES) {
      expect(e.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(MUSCLE_GROUPS).toContain(e.muscleGroup)
      expect(EQUIPMENT).toContain(e.equipment)
      expect(e.since).toBeLessThanOrEqual(BUILT_IN_EXERCISES_VERSION)
    }
  })

  it('seeds everything on a new account and nothing once up to date', () => {
    expect(builtInsToSeed(0, 1)).toHaveLength(BUILT_IN_EXERCISES.length)
    expect(builtInsToSeed(BUILT_IN_EXERCISES_VERSION, 1)).toHaveLength(0)
    expect(builtInsToSeed(0, 1).every((e) => !e.custom && !e.archived)).toBe(true)
  })
})

describe('findDuplicateExercise', () => {
  const existing: Exercise[] = builtInsToSeed(0, 1)

  it('ignores case and extra spaces', () => {
    expect(findDuplicateExercise('  bench   PRESS ', existing)?.id).toBe('bench-press')
  })

  it('ignores archived exercises', () => {
    const archived = existing.map((e) => (e.id === 'bench-press' ? { ...e, archived: true } : e))
    expect(findDuplicateExercise('Bench Press', archived)).toBeUndefined()
  })

  it('finds nothing for a new name', () => {
    expect(findDuplicateExercise('Landmine Press', existing)).toBeUndefined()
  })
})

describe('tidyExerciseName', () => {
  it('title-cases names typed in lowercase', () => {
    expect(tidyExerciseName('  landmine   press ')).toBe('Landmine Press')
    expect(tidyExerciseName('single-arm row')).toBe('Single-Arm Row')
  })

  it('keeps casing you chose', () => {
    expect(tidyExerciseName('JM Press')).toBe('JM Press')
  })
})
