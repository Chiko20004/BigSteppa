/** Pure helpers for the step-sync route, kept apart from fetch() so they can be tested. */

/** Today's date and clock time where the phone is. Falls back to Paris for an unknown zone. */
export function localDayAndTime(now: Date, timeZone: string): { date: string; time: string } {
  const format = (zone: string) => ({
    date: new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
    time: new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now),
  })
  try {
    return format(timeZone)
  } catch {
    return format('Europe/Paris')
  }
}

/**
 * One Firestore write for the day's steps. "maximum" keeps the higher count,
 * so a run that reads fewer steps (or a late sync of an earlier number) never
 * lowers what's saved.
 */
export function stepsCommitBody(project: string, uid: string, date: string, time: string, steps: number) {
  return {
    writes: [
      {
        update: {
          name: `projects/${project}/databases/(default)/documents/users/${uid}/steps/${date}`,
          fields: { date: { stringValue: date }, time: { stringValue: time } },
        },
        updateMask: { fieldPaths: ['date', 'time'] },
        updateTransforms: [{ fieldPath: 'steps', maximum: { integerValue: String(steps) } }],
      },
    ],
  }
}
