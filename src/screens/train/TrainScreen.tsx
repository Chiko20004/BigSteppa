import { ChevronRight } from 'lucide-react'
import { useAppData } from '../../app/AppData'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { useNow } from '../../hooks/useNow'
import { daysBetween } from '../../logic/dates'
import { relativeDay, sessionLabel } from '../../logic/home'
import { formatDuration, minutesSince } from '../../logic/workoutEditor'
import { recentWorkoutsQuery } from '../../lib/workouts'
import { StepsCard } from './StepsCard'
import type { LocalDate, Workout } from '../../model/types'
import { formatShortDate } from '../../ui/format'

const HISTORY_SIZE = 30

function summary(w: Workout): string {
  const parts: string[] = []
  if (w.type === 'gym') {
    const sets = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.reps > 0 && !s.warmup).length, 0)
    parts.push(`${w.exerciseIds.length} ${w.exerciseIds.length === 1 ? 'exercise' : 'exercises'}, ${sets} sets`)
  } else if (w.distanceKm !== null) {
    parts.push(`${w.distanceKm} km`)
  }
  if (w.durationMin !== null) parts.push(formatDuration(w.durationMin))
  return parts.join(', ')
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
  const now = useNow(30_000)
  const recent = useLiveQuery(`trainHistory/${uid}`, () => recentWorkoutsQuery(uid, HISTORY_SIZE))
  const history = dataOr(recent, [])
    .filter((w) => w.id !== active?.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)

  return (
    <div className="flex flex-col gap-7 px-5 pt-3 pb-6">
      <h1 className="text-[28px] leading-none font-black tracking-tight [font-stretch:62%]">Train</h1>

      <StepsCard />

      {active ? (
        <button
          type="button"
          onClick={startOrResume}
          className="flex items-center justify-between rounded-2xl bg-chalk px-5 py-4 text-left text-iron active:opacity-80"
        >
          <span>
            <span className="block text-[17px] font-semibold">Resume workout</span>
            <span className="block text-[15px] opacity-70">
              In progress, {formatDuration(minutesSince(active.startedAt, now))}
            </span>
          </span>
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={startOrResume}
            className="rounded-2xl bg-chalk py-3.5 text-[17px] font-semibold text-iron active:opacity-80"
          >
            Start workout
          </button>
          <button
            type="button"
            onClick={logSport}
            className="rounded-2xl bg-iron-2 py-3.5 text-[17px] font-semibold active:bg-iron-3"
          >
            Log sport
          </button>
        </div>
      )}

      <section>
        <h2 className="mb-2 text-[15px] text-muted">History</h2>
        {recent.status === 'loading' ? null : history.length === 0 ? (
          <p className="text-muted">Your sessions will show up here.</p>
        ) : (
          <ul className="overflow-hidden rounded-xl bg-iron-2">
            {history.map((w, i) => (
              <li key={w.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                <button
                  type="button"
                  onClick={() => open(w)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{sessionLabel(w, exercisesById)}</span>
                    <span className="block text-[14px] text-muted">
                      {when(w.date, today)}, {summary(w)}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {history.length >= HISTORY_SIZE - 1 && (
          <p className="mt-3 text-[14px] text-muted">Showing your last {HISTORY_SIZE} sessions.</p>
        )}
      </section>
    </div>
  )
}
