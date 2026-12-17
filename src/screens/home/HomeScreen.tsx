import { ChevronRight, Dumbbell, Footprints, Plus, Settings } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import type { Tab } from '../../app/tabs'
import { dataOr, useLiveDoc, useLiveQuery } from '../../hooks/useLive'
import { resolveGoals } from '../../logic/goals'
import { addDays } from '../../logic/dates'
import { liftChange, relativeDay, sessionLabel, weekOf, type LiftChange } from '../../logic/home'
import { weeklyStreak } from '../../logic/streaks'
import { dayTotals } from '../../logic/nutrition'
import { progressionSeries, type ExerciseSummary } from '../../logic/progression'
import { dayRef } from '../../lib/refs'
import { exerciseHistoryQuery, recentWorkoutsQuery, workoutsBetweenQuery } from '../../lib/workouts'
import type { GymWorkout, Workout } from '../../model/types'
import { formatDelta, formatKg, formatLongDate } from '../../ui/format'
import { Plate } from '../../ui/Plate'
import { Sparkline } from '../../ui/Sparkline'
import { haptic } from '../../lib/haptics'
import { GoalsSheet } from '../goals/GoalsSheet'
import { SettingsSheet } from '../settings/SettingsSheet'
import { TrackedLiftsSheet } from './TrackedLiftsSheet'

export function HomeScreen({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const { today } = useAppData()
  const { active, startOrResume } = useWorkoutLauncher()
  const [sheet, setSheet] = useState<'goals' | 'lifts' | 'settings' | null>(null)

  return (
    <div className="flex flex-col gap-8 px-5 pt-4 pb-6">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="display text-[40px] italic">BigSteppa</h1>
          <p className="label mt-2">{formatLongDate(today)}</p>
        </div>
        <button
          type="button"
          onClick={() => setSheet('settings')}
          aria-label="Settings"
          className="press -mr-1 flex size-11 items-center justify-center rounded-full bg-iron-2 text-chalk"
        >
          <Settings size={21} />
        </button>
      </header>

      <TodaySection onSetGoals={() => setSheet('goals')} />

      <div className="-mt-2 grid grid-cols-[1.35fr_1fr] gap-3">
        <button
          type="button"
          onClick={() => {
            haptic()
            startOrResume()
          }}
          className="press flex h-[60px] items-center justify-center gap-2.5 rounded-full bg-chalk text-[17px] font-bold text-iron shadow-[0_10px_28px_-12px_rgb(243_240_232/0.5)]"
        >
          {active ? (
            <span aria-hidden="true" className="animate-live size-2.5 rounded-full bg-plate-red" />
          ) : (
            <Dumbbell size={20} strokeWidth={2.4} aria-hidden="true" />
          )}
          {active ? 'Resume workout' : 'Start workout'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('food')}
          className="press flex h-[60px] items-center justify-center gap-2 rounded-full bg-iron-2 text-[17px] font-semibold"
        >
          <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
          Log food
        </button>
      </div>

      <WeekSection />
      <TrackedLiftsSection onEdit={() => setSheet('lifts')} />
      <LastSessionSection />

      {sheet === 'goals' && <GoalsSheet onClose={() => setSheet(null)} />}
      {sheet === 'lifts' && <TrackedLiftsSheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </div>
  )
}

function SectionTitle({ children, action }: { children: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="label">{children}</h2>
      {action && (
        <button type="button" onClick={action.onClick} className="-my-2 py-2 text-[15px] font-semibold">
          {action.label}
        </button>
      )}
    </div>
  )
}

function TodaySection({ onSetGoals }: { onSetGoals: () => void }) {
  const { uid, today, settings, latestWeighIn } = useAppData()
  const day = useLiveDoc(`day/${uid}/${today}`, () => dayRef(uid, today))
  const totals = dayTotals(dataOr(day, null))
  const goals = resolveGoals(settings, latestWeighIn?.kg ?? null, Number(today.slice(0, 4)))

  return (
    <section aria-label="Today">
      <div className="grid grid-cols-2 gap-4">
        <Plate label="Calories" unit="kcal" value={totals.kcal} goal={goals.calories?.value ?? null} color="red" />
        <Plate label="Protein" unit="g" value={totals.proteinG} goal={goals.proteinG?.value ?? null} color="blue" />
      </div>
      {(!goals.calories || !goals.proteinG) && (
        <button
          type="button"
          onClick={onSetGoals}
          className="press mt-5 flex w-full items-center justify-between rounded-2xl border border-dashed border-iron-4 px-4 py-3.5 text-left"
        >
          <span>
            <span className="block font-semibold">Set your goals</span>
            <span className="block text-[14px] text-muted">See what’s left to eat today.</span>
          </span>
          <ChevronRight size={20} className="text-muted" aria-hidden="true" />
        </button>
      )}
    </section>
  )
}

/** Latest session: newest date, and the later start time when two share a date. */
function latest(workouts: Workout[]): Workout | null {
  return [...workouts].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)[0] ?? null
}

function LastSessionSection() {
  const { uid, today, exercisesById } = useAppData()
  const { open } = useWorkoutLauncher()
  const recent = useLiveQuery(`recent/${uid}`, () => recentWorkoutsQuery(uid, 3))
  const last = latest(dataOr(recent, []).filter((w) => w.durationMin !== null))

  let detail = ''
  if (last) {
    const when = relativeDay(last.date, today)
    const what =
      last.type === 'gym'
        ? `${last.exerciseIds.length} ${last.exerciseIds.length === 1 ? 'exercise' : 'exercises'}`
        : last.distanceKm !== null
          ? `${last.distanceKm} km`
          : null
    detail = what ? `${when[0]?.toUpperCase()}${when.slice(1)}, ${what}` : `${when[0]?.toUpperCase()}${when.slice(1)}`
  }

  return (
    <section>
      <SectionTitle>Last session</SectionTitle>
      {recent.status === 'loading' ? (
        <div className="h-[76px]" />
      ) : last ? (
        <button
          type="button"
          onClick={() => open(last)}
          className="press flex w-full items-center gap-4 rounded-3xl bg-iron-2 py-3.5 pr-4 pl-3.5 text-left"
        >
          <span
            aria-hidden="true"
            className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
              last.type === 'gym' ? 'bg-chalk text-iron' : 'bg-iron-3 text-chalk'
            }`}
          >
            {last.type === 'gym' ? <Dumbbell size={22} strokeWidth={2.2} /> : <Footprints size={22} strokeWidth={2.2} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-semibold">{sessionLabel(last, exercisesById)}</span>
            <span className="block text-[14px] text-muted">{detail}</span>
          </span>
          {last.durationMin !== null && (
            <span className="text-right">
              <span className="numeral block text-[24px]">{last.durationMin}</span>
              <span className="block text-[12px] text-muted">min</span>
            </span>
          )}
        </button>
      ) : (
        <p className="text-muted">No sessions yet. Your last one shows up here.</p>
      )}
    </section>
  )
}

function TrackedLiftsSection({ onEdit }: { onEdit: () => void }) {
  const { settings } = useAppData()
  const ids = settings.trackedExerciseIds

  return (
    <section>
      <SectionTitle action={ids.length > 0 ? { label: 'Edit', onClick: onEdit } : undefined}>
        Tracked lifts
      </SectionTitle>
      {ids.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-iron-4 px-4 py-6 text-center">
          <p className="text-[15px] text-muted">Follow up to four lifts here with your latest best set.</p>
          <button type="button" onClick={onEdit} className="press mt-3 rounded-full bg-chalk px-5 py-2.5 font-semibold text-iron">
            Choose lifts
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {ids.map((id) => (
            <LiftCard key={id} exerciseId={id} />
          ))}
        </ul>
      )}
    </section>
  )
}

function changeText(change: LiftChange): { text: string; up: boolean } {
  switch (change.kind) {
    case 'first':
      return { text: 'First session', up: false }
    case 'same':
      return { text: 'Same as last time', up: false }
    case 'kg':
      return { text: `${formatDelta(change.delta)} kg vs last time`, up: change.delta > 0 }
    case 'reps': {
      const reps = Math.abs(change.delta) === 1 ? 'rep' : 'reps'
      return { text: `${formatDelta(change.delta)} ${reps} vs last time`, up: change.delta > 0 }
    }
    case 'tradeoff':
      return { text: `Last time ${setText(change.previous)}`, up: false }
  }
}

function setText(set: { kg: number; reps: number }): string {
  return set.kg > 0 ? `${formatKg(set.kg)} × ${set.reps}` : `${set.reps} reps`
}

/** What the sparkline follows: estimated max for weighted lifts, best reps for bodyweight ones. */
const strength = (s: ExerciseSummary): number =>
  s.bestSet && s.bestSet.kg > 0 ? s.estimated1RM : (s.bestSet?.reps ?? 0)

/** Sessions shown in each lift's trend line. */
const TREND_SESSIONS = 8

function LiftCard({ exerciseId }: { exerciseId: string }) {
  const { uid, exercisesById } = useAppData()
  const history = useLiveQuery(`history/${uid}/${exerciseId}`, () =>
    exerciseHistoryQuery(uid, exerciseId, TREND_SESSIONS),
  )
  const name = exercisesById.get(exerciseId)?.name ?? 'Removed exercise'

  const gym = dataOr(history, []).filter((w): w is GymWorkout => w.type === 'gym' && w.durationMin !== null)
  const series = progressionSeries(gym, exerciseId)
  const current = series.at(-1) ?? null
  const previous = series.at(-2) ?? null
  const best = current?.bestSet
  const change = current ? changeText(liftChange(current, previous)) : null

  return (
    <li className="flex min-h-[132px] flex-col rounded-3xl bg-iron-2 px-4 pt-3.5 pb-3">
      <p className="truncate text-[14px] font-medium text-muted">{name}</p>
      {history.status === 'error' ? (
        <p className="mt-auto text-[14px] text-muted">History isn’t available yet.</p>
      ) : best ? (
        <>
          <p className="display mt-2 text-[36px]">{setText(best)}</p>
          <Sparkline
            values={series.map(strength)}
            color={change?.up ? 'var(--color-plate-green)' : 'var(--color-faint)'}
            className="mt-2 h-7 w-full"
          />
          <p className={`mt-auto pt-1.5 text-[13px] font-medium ${change?.up ? 'text-plate-green' : 'text-muted'}`}>
            {change?.text}
          </p>
        </>
      ) : (
        <p className="mt-auto text-[14px] text-muted">{history.status === 'loading' ? '' : 'No sessions yet'}</p>
      )}
    </li>
  )
}

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

/** How far back the streak looks; a longer streak shows as "26+". */
const STREAK_WEEKS = 26

function WeekSection() {
  const { uid, today, settings } = useAppData()
  const week = weekOf(today)
  const from = week[0] ?? today
  const to = week[6] ?? today
  const workouts = useLiveQuery(`week/${uid}/${from}`, () => workoutsBetweenQuery(uid, from, to))
  const trained = new Set(dataOr(workouts, []).map((w) => w.date))
  const streakFrom = addDays(from, -7 * STREAK_WEEKS)
  const recent = useLiveQuery(`streak/${uid}/${streakFrom}`, () => workoutsBetweenQuery(uid, streakFrom, today))
  const target = settings.weeklyTarget
  const streak = weeklyStreak(
    dataOr(recent, []).map((w) => w.date),
    today,
    target,
  )

  return (
    <section>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="label">This week</h2>
          <p className={`mt-1.5 text-[15px] ${streak.hitThisWeek ? 'font-semibold text-plate-green' : 'text-muted'}`}>
            {streak.thisWeek} of {target} sessions{streak.hitThisWeek ? ', target hit' : ''}
          </p>
        </div>
        {streak.weeks > 0 && (
          <p className="flex items-baseline gap-1.5 text-right">
            <span className="display text-[44px]">
              {streak.weeks >= STREAK_WEEKS ? `${STREAK_WEEKS}+` : streak.weeks}
            </span>
            <span className="text-[14px] leading-tight text-muted">
              {streak.weeks === 1 ? 'week' : 'weeks'}
              <br />
              in a row
            </span>
          </p>
        )}
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {week.map((date, i) => {
          const done = trained.has(date)
          const isToday = date === today
          const future = date > today
          return (
            <li
              key={date}
              className="flex flex-col items-center gap-2"
              aria-label={`${WEEKDAY_NAMES[i]}${isToday ? ', today' : ''}: ${done ? 'trained' : future ? 'upcoming' : 'rest'}`}
            >
              {/* Trained days are little plates: chalk with a hub hole. */}
              <span
                aria-hidden="true"
                className={`relative flex aspect-square w-full max-w-[42px] items-center justify-center rounded-full ${
                  done
                    ? 'bg-chalk'
                    : future
                      ? 'border border-dashed border-iron-4'
                      : 'bg-iron-2'
                } ${isToday ? 'ring-2 ring-plate-red ring-offset-[3px] ring-offset-iron' : ''}`}
              >
                {done && <span className="size-[28%] rounded-full bg-iron shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]" />}
              </span>
              <span className={`text-[12px] ${isToday ? 'font-bold text-chalk' : 'text-muted'}`} aria-hidden="true">
                {WEEKDAY_LETTERS[i]}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
