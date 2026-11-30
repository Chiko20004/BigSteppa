import { describe, expect, it } from 'vitest'
import { clampRest, formatClock, justLogged, secondsLeft } from './restTimer'
import { EMPTY_SET } from './workoutEditor'

describe('rest timer', () => {
  it('clamps lengths to 15 s – 10 min in 5 s steps', () => {
    expect(clampRest(0)).toBe(15)
    expect(clampRest(137)).toBe(135)
    expect(clampRest(9999)).toBe(600)
  })

  it('counts down from the end time and never goes negative', () => {
    expect(secondsLeft(10_000, 0)).toBe(10)
    expect(secondsLeft(10_000, 9_001)).toBe(1)
    expect(secondsLeft(10_000, 12_000)).toBe(0)
  })

  it('formats as a clock', () => {
    expect(formatClock(102)).toBe('1:42')
    expect(formatClock(5)).toBe('0:05')
    expect(formatClock(120)).toBe('2:00')
  })

  it('starts only when a row becomes logged', () => {
    const done = { kg: '80', reps: '8', warmup: false }
    expect(justLogged(EMPTY_SET, done)).toBe(true)
    expect(justLogged({ ...done, reps: '1' }, done)).toBe(false)
    expect(justLogged(done, { ...done, kg: '82.5' })).toBe(false)
    expect(justLogged({ ...done, reps: '' }, { ...done, reps: '' })).toBe(false)
  })
})
