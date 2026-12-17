import { ChevronUp } from 'lucide-react'
import { useNow } from '../hooks/useNow'
import { elapsedClock } from '../logic/workoutEditor'
import { useWorkoutLauncher } from './WorkoutLauncher'

/**
 * The session in progress, floating above the tab bar on every tab, so you
 * can check food or progress mid-workout and jump straight back in.
 */
export function LiveWorkoutBar({ hidden = false }: { hidden?: boolean }) {
  const { active, isOpen, startOrResume } = useWorkoutLauncher()
  const now = useNow(1000)
  if (!active || isOpen || hidden) return null
  const sets = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.reps > 0 && !s.warmup).length, 0)

  return (
    <div className="animate-rise fixed inset-x-0 bottom-[calc(max(calc(var(--safe-bottom)-10px),12px)+72px)] z-40 px-4">
      <button
        type="button"
        onClick={startOrResume}
        className="glass press mx-auto flex h-[54px] w-full max-w-lg items-center gap-3 rounded-full pr-5 pl-5 text-left"
      >
        <span aria-hidden="true" className="animate-live size-2.5 shrink-0 rounded-full bg-plate-red" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-tight font-semibold">Workout in progress</span>
          <span className="block text-[13px] leading-tight text-muted">
            {sets} {sets === 1 ? 'set' : 'sets'} logged
          </span>
        </span>
        <span className="numeral text-[24px]" aria-label="Elapsed time">
          {elapsedClock(active.startedAt, now)}
        </span>
        <ChevronUp size={20} className="text-muted" aria-hidden="true" />
      </button>
    </div>
  )
}
