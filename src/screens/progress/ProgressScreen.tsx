import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { addDays, daysBetween } from '../../logic/dates'
import { relativeDay } from '../../logic/home'
import { exercisesUsed, weightChange, weightTrend } from '../../logic/progress'
import { weighInsSinceQuery } from '../../lib/weighIns'
import { recentWorkoutsQuery } from '../../lib/workouts'
import type { LocalDate, WeighIn } from '../../model/types'
import { formatDelta, formatKg, formatShortDate } from '../../ui/format'
import { LineChart } from '../../ui/LineChart'
import { MuscleThumb } from '../../ui/MuscleMap'
import { musclesFor } from '../../data/exerciseMuscles'
import { ExerciseProgressSheet } from './ExerciseProgressSheet'
import { WeighInSheet } from './WeighInSheet'

/** How far back the weight chart goes. */
const WEIGHT_DAYS = 180
/** Sessions scanned to list the exercises you've done. */
const RECENT_SESSIONS = 200

export function ProgressScreen() {
  const [openExercise, setOpenExercise] = useState<string | null>(null)
  const [weighIn, setWeighIn] = useState<{ date?: LocalDate } | null>(null)
  const { uid, today } = useAppData()
  const from = addDays(today, -WEIGHT_DAYS)
  const weighIns = dataOr(useLiveQuery(`weighIns/${uid}/${from}`, () => weighInsSinceQuery(uid, from)), [])

  return (
    <div className="flex flex-col gap-8 px-5 pt-3 pb-6">
      <h1 className="text-[28px] leading-none font-black tracking-tight [font-stretch:62%]">Progress</h1>
      <BodyweightSection weighIns={weighIns} onLog={(date) => setWeighIn({ date })} />
      <ExercisesSection onOpen={setOpenExercise} />

      {openExercise && <ExerciseProgressSheet exerciseId={openExercise} onClose={() => setOpenExercise(null)} />}
      {weighIn && <WeighInSheet existing={weighIns} initialDate={weighIn.date} onClose={() => setWeighIn(null)} />}
    </div>
  )
}

function BodyweightSection({ weighIns, onLog }: { weighIns: WeighIn[]; onLog: (date?: LocalDate) => void }) {
  const points = weightTrend(weighIns)
  const change = weightChange(points)
  const latest = points.at(-1)

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[15px] text-muted">Bodyweight</h2>
        <button type="button" onClick={() => onLog()} className="-my-2 py-2 text-[15px] font-medium">
          Log weight
        </button>
      </div>

      {!latest ? (
        <p className="text-muted">
          Weigh in a few mornings a week. Single days swing with water and salt; the 7-day average shows the real trend.
        </p>
      ) : (
        <>
          {points.length > 1 ? (
            <LineChart
              points={points.map((p) => ({ date: p.date, y: p.avg, dot: p.kg }))}
              color="var(--color-chalk)"
              markers={false}
              format={formatKg}
              label={`Bodyweight 7-day average over ${points.length} weigh-ins`}
              readout={(p) => (
                <span className="flex items-baseline gap-2">
                  <span className="numeral text-[28px]">{formatKg(p.y)}</span>
                  <span className="text-muted">kg average</span>
                  <span className="text-[14px] text-muted">weighed {formatKg(p.dot ?? p.y)}</span>
                </span>
              )}
            />
          ) : (
            <p>
              <span className="numeral text-[28px]">{formatKg(latest.kg)}</span> <span className="text-muted">kg</span>
            </p>
          )}

          <div className="mt-3 flex items-center gap-5 text-[13px] text-muted" aria-hidden="true">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-chalk" /> 7-day average
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-muted" /> Weigh-in
            </span>
          </div>

          <p className="mt-3 text-[15px]">
            {change
              ? `Average ${change.delta === 0 ? 'unchanged' : `${formatDelta(change.delta)} kg`} since ${formatShortDate(change.since)}.`
              : 'The change shows once you have two weeks of weigh-ins.'}
          </p>

          <ul className="mt-4 overflow-hidden rounded-xl bg-iron-2" aria-label="Recent weigh-ins">
            {[...weighIns]
              .reverse()
              .slice(0, 5)
              .map((w, i) => (
                <li key={w.date} className={i > 0 ? 'border-t border-iron-3' : ''}>
                  <button
                    type="button"
                    onClick={() => onLog(w.date)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left"
                  >
                    <span className="text-muted">{formatShortDate(w.date)}</span>
                    <span className="tabular-nums">{formatKg(w.kg)} kg</span>
                  </button>
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  )
}

function ExercisesSection({ onOpen }: { onOpen: (exerciseId: string) => void }) {
  const { uid, today, settings, exercisesById } = useAppData()
  const recent = useLiveQuery(`progressWorkouts/${uid}`, () => recentWorkoutsQuery(uid, RECENT_SESSIONS))
  const finished = dataOr(recent, []).filter((w) => w.durationMin !== null)
  const used = exercisesUsed(finished)
  const tracked = settings.trackedExerciseIds
  const ordered = [
    ...tracked.flatMap((id) => used.filter((u) => u.exerciseId === id)),
    ...used.filter((u) => !tracked.includes(u.exerciseId)),
  ]

  const when = (date: LocalDate) =>
    daysBetween(date, today) > 6 ? formatShortDate(date) : relativeDay(date, today)

  return (
    <section>
      <h2 className="mb-3 text-[15px] text-muted">Exercises</h2>
      {recent.status === 'loading' ? null : ordered.length === 0 ? (
        <p className="text-muted">Finish a workout and every exercise you did shows up here, with charts and records.</p>
      ) : (
        <ul className="overflow-hidden rounded-xl bg-iron-2">
          {ordered.map((u, i) => {
            const exercise = exercisesById.get(u.exerciseId)
            return (
              <li key={u.exerciseId} className={i > 0 ? 'border-t border-iron-3' : ''}>
                <button
                  type="button"
                  onClick={() => onOpen(u.exerciseId)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
                >
                  {exercise && <MuscleThumb targets={musclesFor(exercise)} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {exercise?.name ?? 'Removed exercise'}
                      {tracked.includes(u.exerciseId) && (
                        <span className="ml-2 text-[13px] font-normal text-muted">tracked</span>
                      )}
                    </span>
                    <span className="block text-[14px] text-muted">
                      {u.sessions} {u.sessions === 1 ? 'session' : 'sessions'}, last {when(u.lastDate)}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
