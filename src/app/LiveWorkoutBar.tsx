import { HOME_GYM } from './config'
import { useNow } from '../hooks/useNow'
import { elapsedClock } from '../logic/workoutEditor'
import { Cover } from '../ui/Cover'
import { useAppData } from './AppData'
import { useLibrary } from './Library'
import { useWorkoutLauncher } from './WorkoutLauncher'

/**
 * The session being recorded, as a mini player above the tab bar on every
 * tab: check your food or progress mid-workout and tap to jump back in.
 */
export function LiveWorkoutBar() {
  const { active, isOpen, startOrResume } = useWorkoutLauncher()
  const { exercisesById } = useAppData()
  const { coverFor, done } = useLibrary()
  const now = useNow(1000)
  if (!active || isOpen) return null
  const current = active.entries.findLast((e) => e.sets.some((s) => s.reps > 0)) ?? active.entries[0]
  const sets = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.reps > 0 && !s.warmup).length, 0)

  return (
    <button
      type="button"
      onClick={startOrResume}
      className="press animate-rise relative mb-2 grid w-full grid-cols-[46px_1fr_auto] items-center gap-3 overflow-hidden rounded-xl bg-iron-3 py-[7px] pr-3.5 pl-[7px] text-left shadow-[0_12px_30px_-10px_#000,inset_0_0_0_1px_rgb(255_255_255/0.06)]"
    >
      <Cover spec={coverFor(active, done.length + 1)} className="w-[46px] rounded-md" />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold">
          {current ? (exercisesById.get(current.exerciseId)?.name ?? 'Workout') : 'Workout'}
        </span>
        <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <span aria-hidden="true" className="animate-live size-2 rounded-full bg-plate-red" />
          Recording at {HOME_GYM}, <span className="tabular-nums">{elapsedClock(active.startedAt, now)}</span>
          {sets > 0 && `, ${sets} ${sets === 1 ? 'set' : 'sets'}`}
        </span>
      </span>
      <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-plate-red">
        <span className="size-3.5 rounded-full bg-iron" />
      </span>
    </button>
  )
}
