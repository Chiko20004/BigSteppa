import { describe, expect, it } from 'vitest'
import type { DayLog, FoodLogEntry } from '../model/types'
import { dayTotals, macrosForGrams, remaining, timeline } from './nutrition'

const food = (id: string, kcal: number, proteinG: number, loggedAt: number): FoodLogEntry => ({
  id,
  foodId: null,
  name: id,
  grams: null,
  loggedAt,
  source: 'manual',
  kcal,
  proteinG,
  carbsG: null,
  fatG: null,
})

const day = (...entries: FoodLogEntry[]): DayLog => ({
  date: '2026-11-30',
  entries: Object.fromEntries(entries.map((e) => [e.id, e])),
  updatedAt: 0,
})

describe('macrosForGrams', () => {
  it('scales the per-100 g label to the portion', () => {
    expect(macrosForGrams({ kcal: 165, proteinG: 31, carbsG: 0, fatG: 3.6 }, 250)).toEqual({
      kcal: 413,
      proteinG: 77.5,
      carbsG: 0,
      fatG: 9,
    })
  })

  it('keeps unknown carbs and fat unknown', () => {
    const m = macrosForGrams({ kcal: 100, proteinG: 10, carbsG: null, fatG: null }, 50)
    expect(m.carbsG).toBe(null)
    expect(m.fatG).toBe(null)
  })
})

describe('dayTotals', () => {
  it('sums every entry without floating-point noise', () => {
    expect(dayTotals(day(food('a', 300, 20.1, 1), food('b', 450, 30.2, 2), food('c', 80, 0.1, 3)))).toEqual({
      kcal: 830,
      proteinG: 50.4,
    })
  })

  it('is zero for a day with nothing logged', () => {
    expect(dayTotals(null)).toEqual({ kcal: 0, proteinG: 0 })
    expect(dayTotals(day())).toEqual({ kcal: 0, proteinG: 0 })
  })
})

describe('timeline', () => {
  it('lists entries in the order they were eaten', () => {
    const t = timeline(day(food('dinner', 700, 40, 3), food('breakfast', 400, 20, 1), food('snack', 200, 10, 2)))
    expect(t.map((e) => e.id)).toEqual(['breakfast', 'snack', 'dinner'])
  })
})

describe('remaining', () => {
  it('is goal minus eaten, negative when over', () => {
    expect(remaining(2500, 1830)).toBe(670)
    expect(remaining(2500, 2700)).toBe(-200)
    expect(remaining(null, 1830)).toBe(null)
  })
})
