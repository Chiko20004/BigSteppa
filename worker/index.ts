import { readStepSyncParams, signInUrl, STEP_SYNC_EMAIL, STEP_SYNC_PATH } from '../src/logic/steps'
import { localDayAndTime, stepsCommitBody } from './stepSync'

/**
 * BigSteppa's server. It serves the app's files, plus one route for the Apple
 * Shortcut: GET /api/steps saves today's step count. The Shortcut only has to
 * open a link; signing in and writing to Firestore happen here.
 */

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

const reply = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })

async function saveSteps(request: Request, url: URL): Promise<Response> {
  try {
    return await trySaveSteps(request, url)
  } catch (error) {
    console.error('Step sync failed', error)
    return reply(502, 'Couldn’t reach Firebase. Try again in a minute.')
  }
}

async function trySaveSteps(request: Request, url: URL): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'POST') return reply(405, 'Use GET.')
  const parsed = readStepSyncParams(url.searchParams)
  if (!parsed.ok) return reply(400, parsed.error)
  const { project, uid, apiKey, password, steps } = parsed.value
  if (steps === 0) return reply(200, 'No steps yet today, so nothing was sent.')

  // Cloudflare knows the phone's time zone from its connection.
  const timeZone = (request as Request & { cf?: { timezone?: string } }).cf?.timezone ?? 'Europe/Paris'
  const { date, time } = localDayAndTime(new Date(), timeZone)

  const signIn = await fetch(signInUrl(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: STEP_SYNC_EMAIL, password, returnSecureToken: true }),
  })
  if (!signIn.ok) {
    return reply(401, `Step sync couldn't sign in as ${STEP_SYNC_EMAIL}. Check the account exists and the password in the link is right.`)
  }
  const { idToken } = (await signIn.json().catch(() => ({}))) as { idToken?: string }
  if (!idToken) return reply(502, 'Step sync sign-in gave no token. Try again.')

  const save = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(stepsCommitBody(project, uid, date, time, steps)),
  })
  if (!save.ok) {
    console.error('Step sync write failed', save.status, await save.text())
    return reply(
      save.status === 403 ? 403 : 502,
      save.status === 403
        ? 'Saving was refused. Publish the latest rules from BigSteppa: Settings → Step sync.'
        : `Saving failed (${save.status}). Try again in a minute.`,
    )
  }
  return reply(200, `Saved ${steps} steps for ${date} at ${time}.`)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === STEP_SYNC_PATH) return saveSteps(request, url)
    return env.ASSETS.fetch(request)
  },
}
