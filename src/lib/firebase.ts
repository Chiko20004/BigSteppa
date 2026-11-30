import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

function requireEnv(name: string): string {
  const value: unknown = import.meta.env[name]
  if (typeof value !== 'string' || value === '') {
    throw new Error(
      `Missing ${name}. Copy .env.example to .env.local and fill it in from the Firebase console.`,
    )
  }
  return value
}

export const app = initializeApp({
  apiKey: requireEnv('VITE_FIREBASE_API_KEY'),
  authDomain: requireEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: requireEnv('VITE_FIREBASE_PROJECT_ID'),
  appId: requireEnv('VITE_FIREBASE_APP_ID'),
})

/** Email + password sign-in. The session is kept on the phone, so you sign in once. */
export const auth = getAuth(app)

/**
 * Local-first: every read and write hits the on-device cache first and syncs
 * with the cloud in the background, so logging works with no signal.
 */
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  ignoreUndefinedProperties: true,
})
