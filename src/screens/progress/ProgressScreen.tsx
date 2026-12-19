import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { addDays, daysBetween } from '../../logic/dates'
import { relativeDay } from '../../logic/home'
import { exercisesUsed, weightChange, weightTrend } from '../../logic/progress'
import { weighInsSinceQuery } from '../../lib/weighIns'
import type { GymWorkout, LocalDate, WeighIn } from '../../model/types'
import { useLibrary } from '../../app/Library'
import { compareSets, workingSets } from '../../logic/progression'
import { SectionTitle } from '../../ui/music'
import { PlaquesSection } from './Plaques'
import { formatDelta, formatKg, formatShortDate, setText } from '../../ui/format'
import { LineChart } from '../../ui/LineChart'
import { MuscleThumb } from '../../ui/MuscleMap'
import { musclesFor } from '../../data/exerciseMuscles'
import { ExerciseProgressSheet } from './ExerciseProgressSheet'
import { WeighInSheet } from './WeighInSheet'

/** How far back the weight chart goes. */
const WEIGHT_DAYS = 180

export function ProgressScreen() {
  const [openExercise, setOpenExercise] = useState<string | null>(null)
  const [weighIn, setWeighIn] = useState<{ date?: LocalDate } | null>(null)
  const { uid, today } = useAppData()
  const from = addDays(today, -WEIGHT_DAYS)
  const weighIns = dataOr(useLiveQuery(`weighIns/${uid}/${from}`, () => weighInsSinceQuery(uid, from)), [])

  return (
    <div className="px-5 pt-3 pb-6">
      <h1 className="goth text-[48px]">Progress</h1>
      <PlaquesSection />
      <BodyweightSection weighIns={weighIns} onLog={(date) => setWeighIn({ date })} />
      <SinglesSection onOpen={setOpenExercise} />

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
      <div className="mt-11 mb-4 flex items-center justify-between">
        <h2 className="goth text-[30px]">Bodyweight</h2>
        <button
          type="button"
          onClick={() => onLog()}
          className="press -my-1 flex items-center gap-1.5 rounded-full bg-chalk py-2 pr-4 pl-3 text-[15px] font-bold text-iron"
        >
          <Plus size={17} strokeWidth={2.6} aria-hidden="true" />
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
              color="var(--color-plate-red)"
              markers={false}
              format={formatKg}
              label={`Bodyweight 7-day average over ${points.length} weigh-ins`}
              readout={(p) => (
                <span className="flex items-baseline gap-2">
                  <span className="display text-[64px]">{formatKg(p.y)}</span>
                  <span className="leading-tight text-muted">
                    <span className="block text-[15px]">kg average</span>
                    <span className="block text-[13px]">weighed {formatKg(p.dot ?? p.y)}</span>
                  </span>
                </span>
              )}
            />
          ) : (
            <p className="flex items-baseline gap-2">
              <span className="display text-[64px]">{formatKg(latest.kg)}</span> <span className="text-muted">kg</span>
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

          {change ? (
            <p className="mt-4 flex items-baseline gap-2 rounded-2xl bg-iron-2 px-4 py-3 text-[15px]">
              <span className="numeral text-[24px]">
                {change.delta === 0 ? '±0' : formatDelta(change.delta)}
              </span>
              <span className="text-muted">kg average since {formatShortDate(change.since)}</span>
            </p>
          ) : (
            <p className="mt-4 text-[15px] text-muted">The change shows once you have two weeks of weigh-ins.</p>
          )}

          <ul className="mt-3 overflow-hidden rounded-3xl bg-iron-2" aria-label="Recent weigh-ins">
            {[...weighIns]
              .reverse()
              .slice(0, 5)
              .map((w, i) => (
                <li key={w.date} className={i > 0 ? 'border-t border-iron-3' : ''}>
                  <button
                    type="button"
                    onClick={() => onLog(w.date)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left active:bg-iron-3"
                  >
                    <span className="text-muted">{formatShortDate(w.date)}</span>
                    <span>
                      <span className="numeral text-[20px]">{formatKg(w.kg)}</span>{' '}
                      <span className="text-[13px] text-muted">kg</span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** Your best set on every lift you've done, like a list of singles. Tap one for its charts. */
function SinglesSection({ onOpen }: { onOpen: (exerciseId: string) => void }) {
  const { today, settings, exercisesById } = useAppData()
  const { done, ready } = useLibrary()
  const gym = done.filter((w): w is GymWorkout => w.type === 'gym')
  const used = exercisesUsed(done)
  const tracked = settings.trackedExerciseIds
  const ordered = [
    ...tracked.flatMap((id) => used.filter((u) => u.exerciseId === id)),
    ...used.filter((u) => !tracked.includes(u.exerciseId)),
  ]
  const bestOf = (id: string) =>
    gym
      .flatMap((w) => w.entries.filter((e) => e.exerciseId === id).flatMap((e) => workingSets(e.sets)))
      .sort(compareSets)[0]

  const when = (date: LocalDate) =>
    daysBetween(date, today) > 6 ? formatShortDate(date) : relativeDay(date, today)

  return (
    <section>
      <SectionTitle title="Singles" note="Your best set on each lift" />
      {!ready ? null : ordered.length === 0 ? (
        <p className="text-muted">Finish a workout and every exercise you did shows up here, with charts and records.</p>
      ) : (
        <ul>
          {ordered.map((u) => {
            const exercise = exercisesById.get(u.exerciseId)
            const best = bestOf(u.exerciseId)
            return (
              <li key={u.exerciseId} className="border-b border-iron-3 last:border-0">
                <button
                  type="button"
                  onClick={() => onOpen(u.exerciseId)}
                  className="flex w-full items-center gap-3.5 py-3 text-left active:bg-iron-2"
                >
                  {exercise && <MuscleThumb targets={musclesFor(exercise)} size={46} />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold">{exercise?.name ?? 'Removed exercise'}</span>
                      {tracked.includes(u.exerciseId) && (
                        <span className="shrink-0 rounded-[3px] bg-plate-red px-1.5 py-0.5 text-[10.5px] font-extrabold text-iron">On repeat</span>
                      )}
                    </span>
                    <span className="block text-[13.5px] text-muted">
                      {u.sessions} {u.sessions === 1 ? 'session' : 'sessions'}, last {when(u.lastDate)}
                    </span>
                  </span>
                  {best && <span className="numeral shrink-0 text-[22px]">{setText(best)}</span>}
                  <ChevronRight size={18} className="shrink-0 text-faint" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
