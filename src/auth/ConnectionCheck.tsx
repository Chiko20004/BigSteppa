import { signOut, type User } from 'firebase/auth'
import { onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { BUILT_IN_EXERCISES } from '../data/builtInExercises'
import { auth } from '../lib/firebase'
import { exercisesCol } from '../lib/refs'
import { ensureUserSetup } from '../lib/setup'

function explain(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error)
  return /permission/i.test(text)
    ? 'Permission denied. Publish the security rules in Firestore → Rules.'
    : text
}

/**
 * Temporary first screen proving the whole loop works on the phone:
 * sign-in, first-time setup, writing to Firestore and syncing back.
 * Replaced by the dashboard once we design it.
 */
export function ConnectionCheck({ user }: { user: User }) {
  const [error, setError] = useState<string | null>(null)
  const [exerciseCount, setExerciseCount] = useState<number | null>(null)
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    ensureUserSetup(user.uid).catch((err: unknown) => setError(explain(err)))
  }, [user.uid])

  useEffect(
    () =>
      onSnapshot(
        exercisesCol(user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          setExerciseCount(snap.size)
          setSynced(!snap.metadata.fromCache && !snap.metadata.hasPendingWrites)
        },
        (err) => setError(explain(err)),
      ),
    [user.uid],
  )

  const expected = BUILT_IN_EXERCISES.length
  const rows: [string, boolean, string][] = [
    ['Signed in', true, user.email ?? user.uid],
    [
      'Exercise list',
      exerciseCount !== null && exerciseCount >= expected,
      exerciseCount === null ? 'loading…' : `${exerciseCount} of ${expected}`,
    ],
    ['Synced with cloud', synced, synced ? 'yes' : 'waiting…'],
  ]

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold text-neutral-100">Connection check</h1>
      <ul className="flex flex-col gap-2">
        {rows.map(([label, ok, detail]) => (
          <li
            key={label}
            className="flex items-center justify-between rounded-xl bg-neutral-900 px-4 py-3"
          >
            <span className="text-neutral-200">
              <span className={ok ? 'text-green-400' : 'text-neutral-500'}>{ok ? '✓' : '○'}</span>{' '}
              {label}
            </span>
            <span className="text-sm text-neutral-400">{detail}</span>
          </li>
        ))}
      </ul>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="button"
        onClick={() => void signOut(auth)}
        className="self-start text-sm text-neutral-500 underline"
      >
        Sign out
      </button>
    </div>
  )
}
