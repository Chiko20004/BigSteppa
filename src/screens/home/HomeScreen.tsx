import { Settings } from 'lucide-react'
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
import { progressionSeries } from '../../logic/progression'
import { dayRef } from '../../lib/refs'
import { exerciseHistoryQuery, recentWorkoutsQuery, workoutsBetweenQuery } from '../../lib/workouts'
import type { GymWorkout, Workout } from '../../model/types'
import { formatDelta, formatKg, formatLongDate } from '../../ui/format'
import { Plate } from '../../ui/Plate'
import { GoalsSheet } from '../goals/GoalsSheet'
import { SettingsSheet } from '../settings/SettingsSheet'
import { TrackedLiftsSheet } from './TrackedLiftsSheet'

export function HomeScreen({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const { today } = useAppData()
  const { active, startOrResume } = useWorkoutLauncher()
  const [sheet, setSheet] = useState<'goals' | 'lifts' | 'settings' | null>(null)

  return (
    <div className="flex flex-col gap-6 px-5 pt-3 pb-6">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] leading-none font-black tracking-tight [font-stretch:62%]">BigSteppa</h1>
          <p className="mt-1 text-[15px] text-muted">{formatLongDate(today)}</p>
        </div>
        <button
          type="button"
          onClick={() => setSheet('settings')}
          aria-label="Settings"
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted active:bg-iron-2"
        >
          <Settings size={24} />
        </button>
      </header>

      <TodaySection onSetGoals={() => setSheet('goals')} />

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={startOrResume}
          className="rounded-2xl bg-chalk py-3.5 text-[17px] font-semibold text-iron active:opacity-80"
        >
          {active ? 'Resume workout' : 'Start workout'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('food')}
          className="rounded-2xl bg-iron-2 py-3.5 text-[17px] font-semibold active:bg-iron-3"
        >
          Log food
        </button>
      </div>

      <LastSessionSection />
      <TrackedLiftsSection onEdit={() => setSheet('lifts')} />
      <WeekSection />

      {sheet === 'goals' && <GoalsSheet onClose={() => setSheet(null)} />}
      {sheet === 'lifts' && <TrackedLiftsSheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </div>
  )
}

function SectionTitle({ children, action }: { children: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mb-2 flex items-baseline justify-between">
      <h2 className="text-[15px] text-muted">{children}</h2>
      {action && (
        <button type="button" onClick={action.onClick} className="-my-2 py-2 text-[15px] font-medium">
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
        <p className="mt-4 text-center text-[15px] text-muted">
          <button type="button" onClick={onSetGoals} className="font-medium text-chalk underline underline-offset-4">
            Set your goals
          </button>{' '}
          to see what’s left today.
        </p>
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
  const recent = useLiveQuery(`recent/${uid}`, () => recentWorkoutsQuery(uid, 3))
  const last = latest(dataOr(recent, []))

  let detail = ''
  if (last) {
    const when = relativeDay(last.date, today)
    const what =
      last.type === 'gym'
        ? `${last.exerciseIds.length} ${last.exerciseIds.length === 1 ? 'exercise' : 'exercises'}`
        : last.durationMin !== null
          ? `${last.durationMin} min`
          : null
    detail = what ? `${when[0]?.toUpperCase()}${when.slice(1)}, ${what}` : when
  }

  return (
    <section>
      <SectionTitle>Last session</SectionTitle>
      {recent.status === 'loading' ? (
        <p className="text-muted">&nbsp;</p>
      ) : last ? (
        <div>
          <p className="text-[19px] font-semibold">{sessionLabel(last, exercisesById)}</p>
          <p className="mt-0.5 text-[15px] text-muted">{detail}</p>
        </div>
      ) : (
        <p className="text-muted">No sessions yet.</p>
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
        <div className="rounded-xl border border-dashed border-iron-3 px-4 py-5 text-center">
          <p className="text-[15px] text-muted">Follow up to four lifts here with your latest best set.</p>
          <button type="button" onClick={onEdit} className="mt-3 rounded-full bg-iron-2 px-5 py-2.5 font-medium">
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

function LiftCard({ exerciseId }: { exerciseId: string }) {
  const { uid, exercisesById } = useAppData()
  const history = useLiveQuery(`history/${uid}/${exerciseId}`, () => exerciseHistoryQuery(uid, exerciseId, 3))
  const name = exercisesById.get(exerciseId)?.name ?? 'Removed exercise'

  const gym = dataOr(history, []).filter((w): w is GymWorkout => w.type === 'gym')
  const series = progressionSeries(gym, exerciseId)
  const current = series.at(-1) ?? null
  const previous = series.at(-2) ?? null
  const best = current?.bestSet
  const change = current ? changeText(liftChange(current, previous)) : null

  return (
    <li className="flex min-h-[92px] flex-col rounded-xl bg-iron-2 px-3.5 py-2.5">
      <p className="truncate text-[15px]">{name}</p>
      {history.status === 'error' ? (
        <p className="mt-auto text-[14px] text-muted">History isn’t available yet.</p>
      ) : best ? (
        <>
          <p className="numeral mt-1.5 text-[26px]">{setText(best)}</p>
          <p className={`mt-auto pt-1 text-[13px] ${change?.up ? 'text-plate-green' : 'text-muted'}`}>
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
      <SectionTitle>This week</SectionTitle>
      <ol className="grid grid-cols-7 gap-1">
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
              <span className={`text-[13px] ${isToday ? 'font-semibold text-chalk' : 'text-muted'}`} aria-hidden="true">
                {WEEKDAY_LETTERS[i]}
              </span>
              <span
                aria-hidden="true"
                className={`size-6 rounded-full ${
                  done ? 'bg-chalk' : future ? 'bg-iron-2/50' : 'bg-iron-2'
                } ${isToday ? 'ring-2 ring-chalk ring-offset-2 ring-offset-iron' : ''}`}
              />
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className={`text-[15px] ${streak.hitThisWeek ? 'text-plate-green' : 'text-muted'}`}>
          {streak.thisWeek} of {target} this week{streak.hitThisWeek ? ', target hit' : ''}
        </p>
        {streak.weeks > 0 && (
          <p className="flex items-baseline gap-1.5">
            <span className="numeral text-[22px]">{streak.weeks >= STREAK_WEEKS ? `${STREAK_WEEKS}+` : streak.weeks}</span>
            <span className="text-[15px] text-muted">{streak.weeks === 1 ? 'week streak' : 'weeks in a row'}</span>
          </p>
        )}
      </div>
    </section>
  )
}
