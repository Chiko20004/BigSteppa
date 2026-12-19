import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { primeBeep } from '../lib/beep'
import { clampRest } from '../logic/restTimer'
import { useLiveDoc } from '../hooks/useLive'
import { workoutRef } from '../lib/refs'
import { finishGymWorkout, startGymWorkout } from '../lib/workouts'
import { newlyCertified, plaques, type Plaque } from '../logic/music'
import { minutesSince, withoutEmpty } from '../logic/workoutEditor'
import type { GymWorkout, SportWorkout, Workout } from '../model/types'
import { AlbumSheet } from '../screens/train/AlbumSheet'
import { NowPlayingSheet } from '../screens/train/NowPlayingSheet'
import { SportSheet } from '../screens/train/SportSheet'
import { WorkoutEditorSheet } from '../screens/train/WorkoutEditorSheet'
import { useAppData } from './AppData'
import { useLibrary } from './Library'

interface WorkoutLauncher {
  /** The gym session in progress, if any. */
  active: GymWorkout | null
  /** Resumes the session in progress, or starts a new one. */
  startOrResume: () => void
  logSport: () => void
  /** Opens a session: the player if it's being recorded, its album page if it's done. */
  open: (workout: Workout) => void
  /** The rest countdown, kept here so it survives closing the workout screen. */
  rest: Rest | null
  /** Starts a rest of this length; 0 means the exercise has its timer off. */
  startRest: (seconds: number) => void
  /** ± seconds on the running rest only (each exercise keeps its own length). */
  adjustRest: (deltaSeconds: number) => void
  stopRest: () => void
  /** A workout or sport screen is open over the tabs. */
  isOpen: boolean
}

export interface Rest {
  endsAt: number
  totalSeconds: number
}

const LauncherContext = createContext<WorkoutLauncher | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkoutLauncher(): WorkoutLauncher {
  const launcher = useContext(LauncherContext)
  if (!launcher) throw new Error('useWorkoutLauncher must be used inside <WorkoutLauncherProvider>')
  return launcher
}

type Open =
  | { kind: 'live'; workout: GymWorkout }
  | { kind: 'album'; workout: Workout; fresh?: boolean; certified?: Plaque[] }
  | { kind: 'edit'; workout: GymWorkout }
  | { kind: 'sport'; workout?: SportWorkout }
  | null

/** Opens workout screens over any tab, so Home and Train share one flow. */
export function WorkoutLauncherProvider({ children }: { children: ReactNode }) {
  const { uid, today, settings } = useAppData()
  const { done } = useLibrary()
  const activeId = settings.activeWorkoutId
  const activeDoc = useLiveDoc(activeId ? `workout/${uid}/${activeId}` : null, () => workoutRef(uid, activeId ?? '_'))
  const active =
    activeDoc.status === 'ready' && activeDoc.data?.type === 'gym' && activeDoc.data.durationMin === null
      ? activeDoc.data
      : null
  const [open, setOpen] = useState<Open>(null)
  const [rest, setRest] = useState<Rest | null>(null)
  // Stable, so the rest bar's auto-hide timer isn't reset by unrelated re-renders.
  const stopRest = useCallback(() => setRest(null), [])

  const launcher: WorkoutLauncher = {
    active,
    startOrResume: () => {
      // Never start a second session while the one in progress is still loading.
      if (activeId && activeDoc.status === 'loading') return
      setOpen({ kind: 'live', workout: active ?? startGymWorkout(uid, today) })
    },
    logSport: () => setOpen({ kind: 'sport' }),
    open: (w) =>
      setOpen(w.type === 'gym' && w.durationMin === null ? { kind: 'live', workout: w } : { kind: 'album', workout: w }),
    rest,
    startRest: (seconds) => {
      if (seconds <= 0) return setRest(null)
      primeBeep()
      setRest({ endsAt: Date.now() + seconds * 1000, totalSeconds: seconds })
    },
    adjustRest: (delta) => {
      if (!rest) return
      const total = clampRest(rest.totalSeconds + delta)
      setRest({ endsAt: rest.endsAt + (total - rest.totalSeconds) * 1000, totalSeconds: total })
    },
    stopRest,
    isOpen: open !== null,
  }

  const close = () => setOpen(null)

  /** Ends the session and opens its album page, with any plaque it just earned. */
  function wrap(w: GymWorkout) {
    const finished: GymWorkout = {
      ...w,
      entries: withoutEmpty(w.entries),
      durationMin: minutesSince(w.startedAt, Date.now()),
      updatedAt: Date.now(),
    }
    finishGymWorkout(uid, w)
    const before = done.filter((x) => x.id !== w.id)
    const certified = newlyCertified(
      plaques(before, today, settings.weeklyTarget),
      plaques([finished, ...before], today, settings.weeklyTarget),
    )
    setOpen({ kind: 'album', workout: finished, fresh: true, certified })
  }

  return (
    <LauncherContext.Provider value={launcher}>
      {children}
      {open?.kind === 'live' && <NowPlayingSheet key={open.workout.id} workout={open.workout} onClose={close} onWrap={wrap} />}
      {open?.kind === 'album' && (
        <AlbumSheet
          key={open.workout.id}
          workout={open.workout}
          fresh={open.fresh}
          certified={open.certified}
          onClose={close}
          onEdit={() =>
            setOpen(open.workout.type === 'gym' ? { kind: 'edit', workout: open.workout } : { kind: 'sport', workout: open.workout })
          }
        />
      )}
      {open?.kind === 'edit' && <WorkoutEditorSheet key={open.workout.id} workout={open.workout} onClose={close} />}
      {open?.kind === 'sport' && <SportSheet key={open.workout?.id ?? 'new'} workout={open.workout} onClose={close} />}
    </LauncherContext.Provider>
  )
}
