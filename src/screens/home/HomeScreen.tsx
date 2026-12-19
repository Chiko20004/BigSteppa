import { ChevronRight, Footprints, Play, Settings, Utensils } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAppData } from '../../app/AppData'
import { HOME_GYM } from '../../app/config'
import { useLibrary } from '../../app/Library'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import type { Tab } from '../../app/tabs'
import { useCountUp } from '../../hooks/useCountUp'
import { dataOr, useLiveDoc } from '../../hooks/useLive'
import { haptic } from '../../lib/haptics'
import { dayRef } from '../../lib/refs'
import { resolveGoals } from '../../logic/goals'
import { sessionLabel, weekOf } from '../../logic/home'
import { dayTotals } from '../../logic/nutrition'
import { bestsBefore, findPRs } from '../../logic/prs'
import { progressionSeries } from '../../logic/progression'
import { weeklyStreak } from '../../logic/streaks'
import type { GymWorkout, LocalDate, Workout } from '../../model/types'
import { Cover, Vinyl } from '../../ui/Cover'
import { formatLoad, formatLongDate, setText } from '../../ui/format'
import { Equalizer, LiveClock, NewSingleTag, Scrubber, SectionTitle, Track, VolumeBar } from '../../ui/music'
import { GoalsSheet } from '../goals/GoalsSheet'
import { SettingsSheet } from '../settings/SettingsSheet'
import { TrackedLiftsSheet } from './TrackedLiftsSheet'

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' })
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const asDate = (d: LocalDate) => {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, day, 12)
}

export function HomeScreen({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const { today } = useAppData()
  const [sheet, setSheet] = useState<'goals' | 'lifts' | 'settings' | null>(null)

  return (
    <div className="px-5 pt-3 pb-6">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="goth text-[36px] text-plate-red">BigSteppa</h1>
          <p className="label mt-1.5">{formatLongDate(today)}</p>
        </div>
        <button
          type="button"
          onClick={() => setSheet('settings')}
          aria-label="Settings"
          className="press -mr-1 flex size-11 items-center justify-center rounded-full bg-iron-2"
        >
          <Settings size={21} />
        </button>
      </header>

      <NowSection onNavigate={onNavigate} onSetGoals={() => setSheet('goals')} />
      <WeekSection />
      <OnRepeatSection onEdit={() => setSheet('lifts')} />
      <RecentlyPlayed />

      {sheet === 'goals' && <GoalsSheet onClose={() => setSheet(null)} />}
      {sheet === 'lifts' && <TrackedLiftsSheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
    </div>
  )
}

/** Today as a record: the sleeve, calories as the song playing, protein as the volume. */
function NowSection({ onNavigate, onSetGoals }: { onNavigate: (tab: Tab) => void; onSetGoals: () => void }) {
  const { uid, today, settings, latestWeighIn } = useAppData()
  const { active, startOrResume, logSport } = useWorkoutLauncher()
  const { done } = useLibrary()
  const day = useLiveDoc(`day/${uid}/${today}`, () => dayRef(uid, today))
  const totals = dayTotals(dataOr(day, null))
  const goals = resolveGoals(settings, latestWeighIn?.kg ?? null, Number(today.slice(0, 4)))
  const kcalGoal = goals.calories?.value ?? null
  const proteinGoal = goals.proteinG?.value ?? null
  const kcal = useCountUp(totals.kcal)
  const date = asDate(today)

  return (
    <section aria-label="Today">
      {/* Runs to the screen edge so the record can peek out and be cut off there. */}
      <div className="relative -mr-5 mt-6 h-[min(72vw,300px)] overflow-x-clip">
        <Cover
          spec={{ kind: 'today', title: weekday.format(date), big: String(date.getDate()).padStart(2, '0'), vol: done.length + 1 }}
          className="relative z-10 h-full"
        />
        <Vinyl
          spinning={!!active}
          className={`animate-slide-out absolute top-[3%] left-0 h-[94%] ${active ? '[--out:40%]' : ''}`}
        />
      </div>

      <div className="mt-6">
        <h2 className="text-[34px] leading-none font-extrabold [font-stretch:85%]">Today</h2>
        <p className="mt-1.5 text-muted">
          {active ? (
            <>
              Recording at {HOME_GYM}, <LiveClock startedAt={active.startedAt} />
            </>
          ) : (
            `Vol. ${done.length + 1} is next`
          )}
        </p>
      </div>

      {kcalGoal !== null ? (
        <div className="mt-5">
          <Scrubber value={totals.kcal} shown={kcal} goal={kcalGoal} />
        </div>
      ) : (
        <button
          type="button"
          onClick={onSetGoals}
          className="press mt-5 flex w-full items-center justify-between rounded-2xl border border-dashed border-iron-4 px-4 py-3.5 text-left"
        >
          <span>
            <span className="block font-semibold">Set your goals</span>
            <span className="block text-[14px] text-muted">Calories play like a song through the day.</span>
          </span>
          <ChevronRight size={20} className="text-muted" aria-hidden="true" />
        </button>
      )}

      {/* Transport: the big play button starts a workout. */}
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-start">
        <button type="button" onClick={() => onNavigate('food')} className="flex flex-col items-center gap-1.5 pt-4 text-[12.5px] font-semibold text-muted">
          <span className="press flex size-14 items-center justify-center rounded-full bg-iron-2 text-chalk">
            <Utensils size={22} aria-hidden="true" />
          </span>
          Log food
        </button>
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => {
              haptic()
              startOrResume()
            }}
            aria-label={active ? 'Resume workout' : 'Start workout'}
            className="press flex size-[92px] items-center justify-center rounded-full bg-plate-red text-iron shadow-[0_16px_40px_-10px_rgb(227_23_28/0.6),inset_0_2px_0_rgb(255_255_255/0.25)]"
          >
            {active ? <Equalizer /> : <Play size={40} fill="currentColor" strokeWidth={0} className="ml-1.5" />}
          </button>
          <span className="mt-2 text-[13px] font-bold">{active ? 'Resume' : 'Start workout'}</span>
        </div>
        <button type="button" onClick={logSport} className="flex flex-col items-center gap-1.5 pt-4 text-[12.5px] font-semibold text-muted">
          <span className="press flex size-14 items-center justify-center rounded-full bg-iron-2 text-chalk">
            <Footprints size={22} aria-hidden="true" />
          </span>
          Log sport
        </button>
      </div>

      {proteinGoal !== null && (
        <div className="mt-6">
          <VolumeBar value={totals.proteinG} goal={proteinGoal} />
        </div>
      )}
    </section>
  )
}

const len = (min: number) => `${min}:00`

/** This week as a tracklist: sessions are tracks, rest days are interludes. */
function WeekSection() {
  const { today, settings, exercisesById } = useAppData()
  const { all, done, ready } = useLibrary()
  const { open, active } = useWorkoutLauncher()
  const week = weekOf(today)
  const streak = weeklyStreak(
    done.map((w) => w.date),
    today,
    settings.weeklyTarget,
  )
  const rows: { key: string; node: ReactNode }[] = []
  let n = 0
  for (const date of week) {
    const day = weekday.format(asDate(date))
    const sessions = all.filter((w) => w.date === date && w.durationMin !== null).reverse()
    for (const w of sessions) {
      n += 1
      rows.push({
        key: w.id,
        node: (
          <Track
            n={String(n).padStart(2, '0')}
            title={sessionLabel(w, exercisesById)}
            bonus={w.type === 'sport'}
            sub={day}
            length={w.durationMin !== null ? len(w.durationMin) : ''}
            onClick={() => open(w)}
            today={date === today}
          />
        ),
      })
    }
    if (date === today && active) {
      rows.push({
        key: 'live',
        node: <Track n={<Equalizer className="h-3.5 gap-0.5" bar="w-[3px] bg-plate-red" />} title="Recording now" sub={`${day}, at ${HOME_GYM}`} today />,
      })
    } else if (sessions.length > 0) {
      continue
    } else if (date < today) {
      rows.push({ key: date, node: <Track n="·" title="Interlude" sub={`${day}, rest day`} kind="rest" /> })
    } else if (date === today) {
      rows.push({ key: date, node: <Track n="▸" title="Not recorded yet" sub="Today" today /> })
    } else {
      rows.push({ key: date, node: <Track n="·" title="Unreleased" sub={day} kind="future" /> })
    }
  }

  return (
    <section>
      <SectionTitle
        title="This week"
        note={
          streak.weeks > 0
            ? `${streak.weeks} ${streak.weeks === 1 ? 'week' : 'weeks'} on the chart`
            : `${streak.thisWeek} of ${settings.weeklyTarget} sessions`
        }
      />
      {ready && <ol>{rows.map((r) => <li key={r.key}>{r.node}</li>)}</ol>}
    </section>
  )
}

/** Tracked lifts as a chart: most improved over the last month at number one. */
function OnRepeatSection({ onEdit }: { onEdit: () => void }) {
  const { settings, exercisesById } = useAppData()
  const { done, ready } = useLibrary()
  const gym = done.filter((w): w is GymWorkout => w.type === 'gym')
  const rows = settings.trackedExerciseIds
    .map((id) => {
      const series = progressionSeries(gym, id)
      const cur = series.at(-1)
      const prev = series.at(-2)
      const monthAgo = series.at(-5) ?? series[0]
      const best = cur?.bestSet ?? null
      const strength = (s: (typeof series)[number] | undefined) =>
        s ? (s.estimated1RM > 0 ? s.estimated1RM : (s.bestSet?.reps ?? 0)) : 0
      const gain = cur && monthAgo && strength(monthAgo) > 0 ? (strength(cur) - strength(monthAgo)) / strength(monthAgo) : 0
      const diff = best && prev?.bestSet ? (best.kg > 0 ? best.kg - prev.bestSet.kg : best.reps - prev.bestSet.reps) : 0
      let isNew = false
      const last = gym.find((w) => w.id === cur?.workoutId)
      if (last) {
        const sets = last.entries.filter((e) => e.exerciseId === id).flatMap((e) => e.sets)
        isNew = findPRs(sets, bestsBefore(gym, id, last)).size > 0
      }
      return { id, best, diff, gain, isNew }
    })
    .sort((a, b) => b.gain - a.gain)

  return (
    <section>
      <SectionTitle title="On repeat" action={{ label: rows.length ? 'Edit' : 'Pick lifts', onClick: onEdit }} />
      {rows.length === 0 ? (
        <p className="text-[15px] text-muted">Pick up to four lifts and they chart here, most improved first.</p>
      ) : (
        ready && (
          <ol>
            {rows.map((r, i) => (
              <li key={r.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 border-b border-iron-3 py-3.5 last:border-0">
                <span className="goth text-center text-[40px] leading-[0.8] text-plate-red">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{exercisesById.get(r.id)?.name ?? 'Removed exercise'}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                    {r.diff > 0 ? (
                      <>
                        <b className="text-chalk">
                          ▲ +{formatLoad(r.diff)} {r.best && r.best.kg > 0 ? 'kg' : 'reps'}
                        </b>{' '}
                        since last time
                      </>
                    ) : r.best ? (
                      'Holding steady'
                    ) : (
                      'Not played yet'
                    )}
                    {r.isNew && <NewSingleTag />}
                  </span>
                </span>
                <span className="numeral text-[30px]">{r.best ? setText(r.best) : '–'}</span>
              </li>
            ))}
          </ol>
        )
      )}
    </section>
  )
}

function RecentlyPlayed() {
  const { done, coverFor } = useLibrary()
  const { open } = useWorkoutLauncher()
  const last: Workout | undefined = done[0]

  return (
    <section>
      <SectionTitle title="Recently played" />
      {last ? (
        <button type="button" onClick={() => open(last)} className="press grid w-full grid-cols-[72px_1fr_auto] items-center gap-3.5 text-left">
          <Cover spec={coverFor(last)} />
          <span className="min-w-0">
            <span className="block truncate font-bold">{coverFor(last).title}</span>
            <span className="block text-[13.5px] text-muted">
              Vol. {coverFor(last).vol}, {shortDate.format(asDate(last.date))}
            </span>
          </span>
          {last.durationMin !== null && <span className="numeral text-[20px] text-muted">{len(last.durationMin)}</span>}
        </button>
      ) : (
        <p className="text-[15px] text-muted">Nothing released yet. Hit play to record your first session.</p>
      )}
    </section>
  )
}
