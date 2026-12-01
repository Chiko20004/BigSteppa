import { describe, expect, it } from 'vitest'
import { localDayAndTime, stepsCommitBody } from './stepSync'

describe('localDayAndTime', () => {
  const lateEvening = new Date('2026-12-01T22:30:00Z')

  it('uses the phone’s time zone, so the day is right when travelling', () => {
    expect(localDayAndTime(lateEvening, 'Europe/Paris')).toEqual({ date: '2026-12-01', time: '23:30' })
    expect(localDayAndTime(lateEvening, 'Asia/Muscat')).toEqual({ date: '2026-12-02', time: '02:30' })
  })

  it('falls back to Paris for an unknown zone', () => {
    expect(localDayAndTime(lateEvening, 'Not/AZone')).toEqual({ date: '2026-12-01', time: '23:30' })
  })
})

describe('stepsCommitBody', () => {
  it('keeps the higher count and stamps the time', () => {
    const w = stepsCommitBody('proj', 'uid1', '2026-12-01', '13:05', 8423).writes[0]
    expect(w?.update.name).toBe('projects/proj/databases/(default)/documents/users/uid1/steps/2026-12-01')
    expect(w?.updateMask.fieldPaths).toEqual(['date', 'time'])
    expect(w?.updateTransforms).toEqual([{ fieldPath: 'steps', maximum: { integerValue: '8423' } }])
  })
})
