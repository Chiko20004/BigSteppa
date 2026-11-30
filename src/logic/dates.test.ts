import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, isLocalDate, toLocalDate } from './dates'

describe('toLocalDate', () => {
  it('keeps a late-evening workout on the same day', () => {
    expect(toLocalDate(new Date(2026, 10, 30, 23, 30))).toBe('2026-11-30')
  })

  it('pads month and day', () => {
    expect(toLocalDate(new Date(2027, 0, 5, 8, 0))).toBe('2027-01-05')
  })
})

describe('addDays', () => {
  it('crosses the October daylight-saving change', () => {
    expect(addDays('2026-10-24', 1)).toBe('2026-10-25')
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26')
  })

  it('crosses the March daylight-saving change', () => {
    expect(addDays('2027-03-27', 1)).toBe('2027-03-28')
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29')
  })

  it('rolls over months, years and leap days', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-11-30', -7)).toBe('2026-11-23')
  })

  it('rejects invalid dates', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow()
    expect(() => addDays('30/11/2026', 1)).toThrow()
  })
})

describe('daysBetween', () => {
  it('counts whole calendar days, ignoring DST', () => {
    expect(daysBetween('2026-10-20', '2026-10-27')).toBe(7)
    expect(daysBetween('2026-11-30', '2026-11-23')).toBe(-7)
  })
})

describe('isLocalDate', () => {
  it('accepts real dates only', () => {
    expect(isLocalDate('2026-11-30')).toBe(true)
    expect(isLocalDate('2026-13-01')).toBe(false)
    expect(isLocalDate('2026-11-3')).toBe(false)
  })
})
