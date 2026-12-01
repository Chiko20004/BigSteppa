import { describe, expect, it } from 'vitest'
import { parseSteps, parseSyncTime, shortcutRunUrl, stepsUrlPrefix } from './steps'

describe('parseSteps', () => {
  it('reads whatever number format the phone sends', () => {
    expect(parseSteps('8423')).toBe(8423)
    expect(parseSteps('8 423')).toBe(8423)
    expect(parseSteps('8 423')).toBe(8423) // French narrow space
    expect(parseSteps('8,423')).toBe(8423)
    expect(parseSteps('8.423')).toBe(8423)
    expect(parseSteps('12,345')).toBe(12345)
    expect(parseSteps('8423.0')).toBe(8423)
    expect(parseSteps('8423,4')).toBe(8423)
    expect(parseSteps(8423)).toBe(8423)
    expect(parseSteps('0')).toBe(0)
  })

  it('rejects nonsense', () => {
    expect(parseSteps('')).toBe(null)
    expect(parseSteps('abc')).toBe(null)
    expect(parseSteps('-5')).toBe(null)
    expect(parseSteps('12 345 678')).toBe(null)
    expect(parseSteps(null)).toBe(null)
  })
})

describe('shortcut details', () => {
  it('reads the sync time', () => {
    expect(parseSyncTime('14:05')).toBe('14:05')
    expect(parseSyncTime('2pm')).toBe(null)
    expect(parseSyncTime(undefined)).toBe(null)
  })

  it('builds the URLs', () => {
    expect(shortcutRunUrl()).toBe('shortcuts://run-shortcut?name=BigSteppa%20Steps')
    expect(stepsUrlPrefix('p', 'u')).toBe(
      'https://firestore.googleapis.com/v1/projects/p/databases/%28default%29/documents/users/u/steps/',
    )
  })
})
