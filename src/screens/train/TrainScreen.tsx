import { ChevronRight, Dumbbell, Plus } from 'lucide-react'
import { useAppData } from '../../app/AppData'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { useNow } from '../../hooks/useNow'
import { haptic } from '../../lib/haptics'
import { daysBetween } from '../../logic/dates'
import { groupByWeek, relativeDay, sessionLabel } from '../../logic/home'
import { elapsedClock } from '../../logic/workoutEditor'
import { recentWorkoutsQuery } from '../../lib/workouts'
import type { LocalDate, Workout } from '../../model/types'
import { formatShortDate } from '../../ui/format'
import { SessionIcon } from '../../ui/SessionIcon'
import { StepsCard } from './StepsCard'

const HISTORY_SIZE = 30

function summary(w: Workout): string {
  if (w.type === 'gym') {
    const sets = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.reps > 0 && !s.warmup).length, 0)
    return `${w.exerciseIds.length} ${w.exerciseIds.length === 1 ? 'exercise' : 'exercises'}, ${sets} sets`
  }
  return w.distanceKm !== null ? `${w.distanceKm} km` : ''
}

/** "Today", "Yesterday", "3 days ago" within a week, then "Mon 23 Nov". */
function when(date: LocalDate, today: LocalDate): string {
  if (daysBetween(date, today) > 6) return formatShortDate(date)
  const rel = relativeDay(date, today)
  return rel.charAt(0).toUpperCase() + rel.slice(1)
}

export function TrainScreen() {
  const { uid, today, exercisesById } = useAppData()
  const { active, startOrResume, logSport, open } = useWorkoutLauncher()
  const recent = useLiveQuery(`trainHistory/${uid}`, () => recentWorkoutsQuery(uid, HISTORY_SIZE))
  const history = dataOr(recent, [])
    .filter((w) => w.id !== active?.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)

  return (
    <div className="flex flex-col gap-7 px-5 pt-4 pb-6">
      <h1 className="display text-[52px]">Train</h1>

      <StepsCard />

      {active ? (
        <LiveCard startedAt={active.startedAt} onResume={startOrResume} />
      ) : (
        <div className="grid grid-cols-[1.35fr_1fr] gap-3">
          <button
            type="button"
            onClick={() => {
              haptic()
              startOrResume()
            }}
            className="press flex h-[60px] items-center justify-center gap-2.5 rounded-full bg-chalk text-[17px] font-bold text-iron shadow-[0_10px_28px_-12px_rgb(243_240_232/0.5)]"
          >
            <Dumbbell size={20} strokeWidth={2.4} aria-hidden="true" />
            Start workout
          </button>
          <button
            type="button"
            onClick={logSport}
            className="press flex h-[60px] items-center justify-center gap-2 rounded-full bg-iron-2 text-[17px] font-semibold"
          >
            <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
            Log sport
          </button>
        </div>
      )}

      {recent.status === 'loading' ? null : history.length === 0 ? (
        <section>
          <h2 className="label mb-3">History</h2>
          <p className="text-muted">Your sessions will show up here.</p>
        </section>
      ) : (
        groupByWeek(history, today).map((group) => (
          <section key={group.label}>
            <h2 className="label mb-3 flex justify-between">
              <span>{group.label}</span>
              <span>
                {group.items.length} {group.items.length === 1 ? 'session' : 'sessions'}
              </span>
            </h2>
            <ul className="overflow-hidden rounded-3xl bg-iron-2">
              {group.items.map((w, i) => (
                <li key={w.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                  <button
                    type="button"
                    onClick={() => open(w)}
                    className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left active:bg-iron-3"
                  >
                    <SessionIcon workout={w} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{sessionLabel(w, exercisesById)}</span>
                      <span className="block truncate text-[14px] text-muted">
                        {when(w.date, today)}
                        {summary(w) ? `, ${summary(w)}` : ''}
                      </span>
                    </span>
                    {w.durationMin !== null && (
                      <span className="shrink-0 text-right">
                        <span className="numeral block text-[22px]">{w.durationMin}</span>
                        <span className="block text-[11px] text-muted">min</span>
                      </span>
                    )}
                    <ChevronRight size={18} className="-mr-1 shrink-0 text-faint" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {history.length >= HISTORY_SIZE - 1 && (
        <p className="-mt-3 text-[14px] text-muted">Showing your last {HISTORY_SIZE} sessions.</p>
      )}
    </div>
  )
}

/** The session in progress: a running clock and one big way back in. */
function LiveCard({ startedAt, onResume }: { startedAt: number; onResume: () => void }) {
  const now = useNow(1000)
  return (
    <button
      type="button"
      onClick={onResume}
      className="press relative flex items-center justify-between overflow-hidden rounded-3xl bg-chalk px-5 py-4 text-left text-iron"
    >
      <span>
        <span className="flex items-center gap-2 text-[15px] font-semibold">
          <span aria-hidden="true" className="animate-live size-2.5 rounded-full bg-plate-red" />
          Workout in progress
        </span>
        <span className="display mt-1.5 block text-[48px]">{elapsedClock(startedAt, now)}</span>
      </span>
      <span className="flex items-center gap-1 rounded-full bg-iron px-4 py-2.5 text-[15px] font-bold text-chalk">
        Resume
        <ChevronRight size={18} aria-hidden="true" />
      </span>
    </button>
  )
}
