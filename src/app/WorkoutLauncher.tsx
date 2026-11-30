import { createContext, useContext, useState, type ReactNode } from 'react'
import { useLiveDoc } from '../hooks/useLive'
import { workoutRef } from '../lib/refs'
import { startGymWorkout } from '../lib/workouts'
import type { GymWorkout, SportWorkout, Workout } from '../model/types'
import { SportSheet } from '../screens/train/SportSheet'
import { WorkoutEditorSheet } from '../screens/train/WorkoutEditorSheet'
import { useAppData } from './AppData'

interface WorkoutLauncher {
  /** The gym session in progress, if any. */
  active: GymWorkout | null
  /** Resumes the session in progress, or starts a new one. */
  startOrResume: () => void
  logSport: () => void
  open: (workout: Workout) => void
}

const LauncherContext = createContext<WorkoutLauncher | null>(null)

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkoutLauncher(): WorkoutLauncher {
  const launcher = useContext(LauncherContext)
  if (!launcher) throw new Error('useWorkoutLauncher must be used inside <WorkoutLauncherProvider>')
  return launcher
}

type Open = { kind: 'gym'; workout: GymWorkout } | { kind: 'sport'; workout?: SportWorkout } | null

/** Opens workout screens over any tab, so Home and Train share one flow. */
export function WorkoutLauncherProvider({ children }: { children: ReactNode }) {
  const { uid, today, settings } = useAppData()
  const activeId = settings.activeWorkoutId
  const activeDoc = useLiveDoc(activeId ? `workout/${uid}/${activeId}` : null, () => workoutRef(uid, activeId ?? '_'))
  const active =
    activeDoc.status === 'ready' && activeDoc.data?.type === 'gym' && activeDoc.data.durationMin === null
      ? activeDoc.data
      : null
  const [open, setOpen] = useState<Open>(null)

  const launcher: WorkoutLauncher = {
    active,
    startOrResume: () => {
      // Never start a second session while the one in progress is still loading.
      if (activeId && activeDoc.status === 'loading') return
      setOpen({ kind: 'gym', workout: active ?? startGymWorkout(uid, today) })
    },
    logSport: () => setOpen({ kind: 'sport' }),
    open: (w) => setOpen(w.type === 'gym' ? { kind: 'gym', workout: w } : { kind: 'sport', workout: w }),
  }

  const close = () => setOpen(null)

  return (
    <LauncherContext.Provider value={launcher}>
      {children}
      {open?.kind === 'gym' && <WorkoutEditorSheet key={open.workout.id} workout={open.workout} onClose={close} />}
      {open?.kind === 'sport' && <SportSheet key={open.workout?.id ?? 'new'} workout={open.workout} onClose={close} />}
    </LauncherContext.Provider>
  )
}
