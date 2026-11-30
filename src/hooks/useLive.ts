import {
  onSnapshot,
  type DocumentReference,
  type Query,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'

export type Live<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: Error }

const LOADING = { status: 'loading' } as const

/**
 * Live data from Firestore. Answers from the on-device cache first (instant,
 * works offline), then updates whenever the data changes.
 *
 * `key` identifies what is being read: when it changes, the subscription is
 * replaced. Pass null to read nothing.
 */
function useLive<T>(key: string | null, subscribe: (emit: (live: Live<T>) => void) => () => void): Live<T> {
  const [state, setState] = useState<{ key: string | null; live: Live<T> }>({ key, live: LOADING })

  useEffect(() => {
    if (key === null) return
    return subscribe((live) => {
      if (live.status === 'error') console.error(`Live read failed: ${key}`, live.error)
      setState({ key, live })
    })
    // `key` fully identifies the subscription; `subscribe` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state.key === key ? state.live : LOADING
}

export function useLiveDoc<T>(key: string | null, ref: () => DocumentReference<T>): Live<T | null> {
  return useLive<T | null>(key, (emit) =>
    onSnapshot(
      ref(),
      (snap) => emit({ status: 'ready', data: snap.exists() ? snap.data() : null }),
      (error) => emit({ status: 'error', error }),
    ),
  )
}

export function useLiveQuery<T>(key: string | null, q: () => Query<T>): Live<T[]> {
  return useLive<T[]>(key, (emit) =>
    onSnapshot(
      q(),
      (snap) => emit({ status: 'ready', data: snap.docs.map((d) => d.data()) }),
      (error) => emit({ status: 'error', error }),
    ),
  )
}

/** The data, or a fallback while loading or after an error. */
export function dataOr<T>(live: Live<T>, fallback: T): T {
  return live.status === 'ready' ? live.data : fallback
}
