import { describe, expect, it } from 'vitest'
import { parseSteps, parseSyncTime, readStepSyncParams, shortcutRunUrl, stepSyncLink } from './steps'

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
    expect(parseSteps('8423 count')).toBe(8423)
    expect(parseSteps('8 423 pas')).toBe(8423)
    expect(parseSteps(8423)).toBe(8423)
    expect(parseSteps('0')).toBe(0)
  })

  it('rejects nonsense', () => {
    expect(parseSteps('')).toBe(null)
    expect(parseSteps('abc')).toBe(null)
    expect(parseSteps('-5')).toBe(null)
    expect(parseSteps('12 345 678')).toBe(null)
    expect(parseSteps(null)).toBe(null)
    expect(parseSteps(-5)).toBe(null)
  })
})

describe('step sync link', () => {
  const link = { project: 'sports-app-b7612', uid: 'P0Tzsj8wCjgUWBvvloQkagPmEvG2', apiKey: 'AIzaKey', password: 'p@ss w&rd' }

  it('round-trips through the server, with the count added at the end', () => {
    const url = new URL(stepSyncLink('https://bigsteppa.example.workers.dev', link) + '8423')
    expect(url.pathname).toBe('/api/steps')
    expect(readStepSyncParams(url.searchParams)).toEqual({ ok: true, value: { ...link, steps: 8423 } })
  })

  it('explains a missing count or a cut-off link', () => {
    const noSteps = new URL(stepSyncLink('https://x.dev', link))
    const r1 = readStepSyncParams(noSteps.searchParams)
    expect(r1.ok).toBe(false)
    expect(!r1.ok && r1.error).toMatch(/step count/)
    const r2 = readStepSyncParams(new URLSearchParams('steps=100'))
    expect(!r2.ok && r2.error).toMatch(/incomplete/)
  })
})

describe('shortcut details', () => {
  it('reads the sync time', () => {
    expect(parseSyncTime('14:05')).toBe('14:05')
    expect(parseSyncTime('2pm')).toBe(null)
    expect(parseSyncTime(undefined)).toBe(null)
  })

  it('builds the run link', () => {
    expect(shortcutRunUrl()).toBe('shortcuts://run-shortcut?name=BigSteppa%20Steps')
  })
})
