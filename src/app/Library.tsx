import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { dataOr, useLiveQuery } from '../hooks/useLive'
import { allWorkoutsQuery } from '../lib/workouts'
import type { CoverSpec } from '../logic/covers'
import { sessionLabel } from '../logic/home'
import { coverKind, releaseNumbers } from '../logic/music'
import type { Workout } from '../model/types'
import { useAppData } from './AppData'

interface Library {
  ready: boolean
  /** Every session, newest first, the one in progress included. */
  all: Workout[]
  /** Finished sessions, newest first. */
  done: Workout[]
  /** Volume number of each finished session. */
  vols: ReadonlyMap<string, number>
  /** The cover for a session. Pass `vol` for the one being recorded. */
  coverFor: (w: Workout, vol?: number) => CoverSpec
}

const LibraryContext = createContext<Library | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useLibrary(): Library {
  const library = useContext(LibraryContext)
  if (!library) throw new Error('useLibrary must be used inside <LibraryProvider>')
  return library
}

/** All your sessions as a record collection, shared by every screen. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const { uid, exercisesById } = useAppData()
  const live = useLiveQuery(`library/${uid}`, () => allWorkoutsQuery(uid))
  const all = dataOr(live, [])

  const library = useMemo<Library>(() => {
    const sorted = [...all].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)
    const vols = releaseNumbers(sorted)
    return {
      ready: live.status !== 'loading',
      all: sorted,
      done: sorted.filter((w) => w.durationMin !== null),
      vols,
      coverFor: (w, vol) => ({
        kind: coverKind(w, exercisesById),
        title: sessionLabel(w, exercisesById),
        vol: vol ?? vols.get(w.id) ?? vols.size + 1,
        km: w.type === 'sport' ? w.distanceKm : null,
      }),
    }
  }, [all, live.status, exercisesById])

  return <LibraryContext.Provider value={library}>{children}</LibraryContext.Provider>
}
