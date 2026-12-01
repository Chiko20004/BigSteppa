/**
 * Step counts come from the iPhone Health app through an Apple Shortcut, since
 * web apps can't read Health. The Shortcut signs in as a separate account that
 * can only write users/{uid}/steps/{date} (see firestore.rules).
 */

export const SHORTCUT_NAME = 'BigSteppa Steps'

/** The step-sync account the Shortcut signs in with. Allowed by email in firestore.rules. */
export const STEP_SYNC_EMAIL = 'steps@bigsteppa.app'

/** A day can't realistically go past this; anything bigger is a misread. */
const MAX_STEPS = 200_000

/**
 * Reads what the Shortcut sent. It sends text, and depending on the phone's
 * region a number can arrive as "8423", "8 423", "8,423" or "8423.0".
 */
export function parseSteps(value: unknown): number | null {
  let n: number | null = null
  if (typeof value === 'number') n = value
  else if (typeof value === 'string') {
    const s = value.replace(/[\s  ']/g, '')
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) n = Number(s.replace(/[.,]/g, ''))
    else if (/^\d+([.,]\d+)?$/.test(s)) n = Number(s.replace(',', '.'))
  }
  if (n === null || !Number.isFinite(n) || n < 0) return null
  const rounded = Math.round(n)
  return rounded <= MAX_STEPS ? rounded : null
}

/** "14:05" or null. */
export function parseSyncTime(value: unknown): string | null {
  return typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value.trim()) ? value.trim() : null
}

/** Opens the Shortcuts app and runs the sync. */
export const shortcutRunUrl = (name = SHORTCUT_NAME): string =>
  `shortcuts://run-shortcut?name=${encodeURIComponent(name)}`

export const signInUrl = (apiKey: string): string =>
  `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`

/** The step document's address, minus the date the Shortcut adds at the end. */
export const stepsUrlPrefix = (projectId: string, uid: string): string =>
  `https://firestore.googleapis.com/v1/projects/${projectId}/databases/%28default%29/documents/users/${uid}/steps/`

/** The body the Shortcut sends. [Date], [Steps] and [Time] are swapped for Shortcut variables. */
export const STEPS_BODY_TEMPLATE =
  '{"fields":{"date":{"stringValue":"[Date]"},"steps":{"stringValue":"[Steps]"},"time":{"stringValue":"[Time]"}}}'
