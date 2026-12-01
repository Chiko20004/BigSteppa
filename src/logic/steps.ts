/**
 * Step counts come from the iPhone Health app through an Apple Shortcut, since
 * web apps can't read Health. The Shortcut opens one link on BigSteppa's own
 * server (worker/index.ts), which signs in as a separate account that can only
 * write users/{uid}/steps/{date} (see firestore.rules).
 */

export const SHORTCUT_NAME = 'BigSteppa Steps'

/** The step-sync account. Allowed by email in firestore.rules. */
export const STEP_SYNC_EMAIL = 'steps@bigsteppa.app'

export const STEP_SYNC_PATH = '/api/steps'

/** A day can't realistically go past this; anything bigger is a misread. */
export const MAX_STEPS = 200_000

/**
 * Reads a step count sent as text. Depending on the phone's region and how
 * Shortcuts formats it, a number can arrive as "8423", "8 423", "8,423",
 * "8423.0" or with a unit after it ("8423 count").
 */
export function parseSteps(value: unknown): number | null {
  let n: number | null = null
  if (typeof value === 'number') n = value
  else if (typeof value === 'string' && !value.trim().startsWith('-')) {
    const run = /\d[\d\s  .,']*/.exec(value.trim())?.[0] ?? ''
    const s = run.replace(/[\s  ']/g, '').replace(/[.,]$/, '')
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
  `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`

export interface StepSyncLink {
  project: string
  uid: string
  apiKey: string
  password: string
}

/**
 * The link the Shortcut opens. It ends with "steps=", and the Shortcut adds
 * today's step count after it.
 */
export function stepSyncLink(origin: string, link: StepSyncLink): string {
  const q = new URLSearchParams({ project: link.project, uid: link.uid, key: link.apiKey, pass: link.password })
  return `${origin}${STEP_SYNC_PATH}?${q.toString()}&steps=`
}

export type StepSyncParams = StepSyncLink & { steps: number }

/** What the server reads back from that link. */
export function readStepSyncParams(params: URLSearchParams): { ok: true; value: StepSyncParams } | { ok: false; error: string } {
  const project = params.get('project') ?? ''
  const uid = params.get('uid') ?? ''
  const apiKey = params.get('key') ?? ''
  const password = params.get('pass') ?? ''
  if (!/^[a-z0-9-]{4,40}$/.test(project) || !/^[A-Za-z0-9]{10,64}$/.test(uid) || apiKey === '' || password === '') {
    return { ok: false, error: 'This link is incomplete. Copy it again from BigSteppa: Settings → Step sync.' }
  }
  const steps = parseSteps(params.get('steps') ?? '')
  if (steps === null) {
    return { ok: false, error: 'No step count at the end of the link. Add the Sum from Calculate Statistics after "steps=".' }
  }
  return { ok: true, value: { project, uid, apiKey, password, steps } }
}
