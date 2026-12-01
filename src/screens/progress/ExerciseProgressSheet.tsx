import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { musclesFor } from '../../data/exerciseMuscles'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import {
  defaultMetric,
  isBodyweight,
  METRICS,
  metricValue,
  personalRecords,
  prSessions,
  type Metric,
} from '../../logic/progress'
import { compareSessions, progressionSeries, type ExerciseSummary } from '../../logic/progression'
import { exerciseHistoryQuery } from '../../lib/workouts'
import type { GymWorkout, WorkSet } from '../../model/types'
import { Segmented } from '../../ui/fields'
import { formatDelta, formatInt, formatKg, formatShortDate } from '../../ui/format'
import { LineChart } from '../../ui/LineChart'
import { MuscleFigure } from '../../ui/MuscleMap'
import { Sheet } from '../../ui/Sheet'

/** Enough history for years of training on one exercise. */
const HISTORY_LIMIT = 300

const setText = (s: WorkSet): string => (s.kg > 0 ? `${formatKg(s.kg)} × ${s.reps}` : `${s.reps} reps`)

export function ExerciseProgressSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  const { uid, exercisesById } = useAppData()
  const exercise = exercisesById.get(exerciseId)
  const name = exercise?.name ?? 'Removed exercise'
  const history = useLiveQuery(`progressHistory/${uid}/${exerciseId}`, () =>
    exerciseHistoryQuery(uid, exerciseId, HISTORY_LIMIT),
  )
  const workouts = dataOr(history, [])
    .filter((w): w is GymWorkout => w.type === 'gym')
    .filter((w) => w.durationMin !== null) // a session still in progress isn't history yet
  const sessions = progressionSeries(workouts, exerciseId)

  return (
    <Sheet title={name} onClose={onClose}>
      {exercise && (
        <div className="mb-8 pt-1">
          <MuscleFigure targets={musclesFor(exercise)} height={190} />
        </div>
      )}
      {history.status === 'loading' ? null : history.status === 'error' ? (
        <p className="pt-2 text-muted">History isn’t available yet. Check that the database index from setup exists.</p>
      ) : sessions.length === 0 ? (
        <p className="pt-2 text-muted">No finished sessions with this exercise yet.</p>
      ) : (
        <Details sessions={sessions} workouts={workouts} exerciseId={exerciseId} />
      )}
    </Sheet>
  )
}

function Details({
  sessions,
  workouts,
  exerciseId,
}: {
  sessions: ExerciseSummary[]
  workouts: GymWorkout[]
  exerciseId: string
}) {
  const bodyweight = isBodyweight(sessions)
  const [metric, setMetric] = useState<Metric>(defaultMetric(sessions))
  const prs = prSessions(sessions, metric)
  const records = personalRecords(sessions)
  const unit = METRICS.find((m) => m.id === metric)?.unit ?? ''
  const fmt = (v: number) => (metric === 'reps' ? String(Math.round(v)) : formatKg(v))
  const metricOptions = bodyweight ? [] : METRICS.filter((m) => m.id !== 'reps')

  return (
    <div className="flex flex-col gap-8 pt-1">
      <section aria-label="Chart">
        {metricOptions.length > 0 && (
          <div className="mb-4">
            <Segmented label="Show" options={metricOptions} value={metric} onChange={setMetric} />
          </div>
        )}
        <LineChart
          points={sessions.map((s) => ({ date: s.date, y: metricValue(s, metric), marked: prs.has(s.workoutId) }))}
          color="var(--color-plate-green)"
          format={fmt}
          label={`${METRICS.find((m) => m.id === metric)?.label} over ${sessions.length} sessions`}
          readout={(p) => {
            const s = sessions.find((x) => x.date === p.date && metricValue(x, metric) === p.y)
            return (
              <span className="flex items-baseline gap-2">
                <span className="numeral text-[28px]">{fmt(p.y)}</span>
                <span className="text-muted">{unit}</span>
                {metric === 'e1rm' && s?.bestSet && (
                  <span className="text-[14px] text-muted">from {setText(s.bestSet)}</span>
                )}
                {p.marked && <span className="text-[14px] font-semibold text-plate-green">PR</span>}
              </span>
            )
          }}
        />
        {metric === 'e1rm' && (
          <p className="mt-2 text-[13px] text-muted">
            Estimated 1RM turns any set into a comparable number (Epley formula). Hollow dots are PRs.
          </p>
        )}
      </section>

      <Records records={records} bodyweight={bodyweight} />

      <Compare sessions={sessions} workouts={workouts} exerciseId={exerciseId} />

      <section>
        <h3 className="mb-2 text-[15px] text-muted">Every session</h3>
        <ul className="overflow-hidden rounded-xl bg-iron-2">
          {[...sessions].reverse().map((s, i) => (
            <li key={s.workoutId} className={`px-4 py-3 ${i > 0 ? 'border-t border-iron-3' : ''}`}>
              <p className="flex items-baseline justify-between">
                <span className="font-medium">{formatShortDate(s.date)}</span>
                {prs.has(s.workoutId) && <span className="text-[13px] font-semibold text-plate-green">PR</span>}
              </p>
              <p className="text-[14px] text-muted">{s.sets.map(setText).join(', ')}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Records({ records, bodyweight }: { records: ReturnType<typeof personalRecords>; bodyweight: boolean }) {
  const tiles: { label: string; value: string; detail: string }[] = []
  if (!bodyweight && records.heaviest) {
    tiles.push({ label: 'Heaviest set', value: setText(records.heaviest.set), detail: formatShortDate(records.heaviest.date) })
  }
  if (!bodyweight && records.best1RM) {
    tiles.push({
      label: 'Best est. 1RM',
      value: `${formatKg(records.best1RM.value)} kg`,
      detail: `${setText(records.best1RM.set)}, ${formatShortDate(records.best1RM.date)}`,
    })
  }
  if (records.mostReps) {
    tiles.push({
      label: 'Most reps',
      value: `${records.mostReps.set.reps} reps`,
      detail: `${records.mostReps.set.kg > 0 ? `at ${formatKg(records.mostReps.set.kg)} kg, ` : ''}${formatShortDate(records.mostReps.date)}`,
    })
  }
  if (!bodyweight && records.bestVolume) {
    tiles.push({ label: 'Best volume', value: `${formatInt(records.bestVolume.value)} kg`, detail: formatShortDate(records.bestVolume.date) })
  }

  return (
    <section>
      <h3 className="mb-2 text-[15px] text-muted">Records</h3>
      <dl className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-xl bg-iron-2 px-3.5 py-3">
            <dt className="text-[14px] text-muted">{t.label}</dt>
            <dd className="numeral mt-1.5 text-[24px]">{t.value}</dd>
            <dd className="mt-1 text-[13px] text-muted">{t.detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Compare({
  sessions,
  workouts,
  exerciseId,
}: {
  sessions: ExerciseSummary[]
  workouts: GymWorkout[]
  exerciseId: string
}) {
  const newest = sessions.at(-1)
  const previous = sessions.at(-2)
  const [fromId, setFromId] = useState(previous?.workoutId ?? '')
  const [toId, setToId] = useState(newest?.workoutId ?? '')

  if (!previous || !newest) {
    return (
      <section>
        <h3 className="mb-2 text-[15px] text-muted">Compare two sessions</h3>
        <p className="text-muted">Log this exercise once more to compare two sessions side by side.</p>
      </section>
    )
  }

  const a = workouts.find((w) => w.id === fromId)
  const b = workouts.find((w) => w.id === toId)
  const comparison = a && b && a.id !== b.id ? compareSessions(a, b, exerciseId) : null
  const options = [...sessions].reverse()
  // Weight and volume rows only mean something when there's weight on the bar.
  const loaded = comparison !== null && (comparison.before.topKg > 0 || comparison.after.topKg > 0)
  const select =
    'w-full appearance-none rounded-lg bg-iron-2 px-3 py-2.5 text-[15px] [color-scheme:dark] outline-none focus:ring-1 focus:ring-muted'

  const change = (n: number, suffix: string) => (
    <span className={n > 0 ? 'text-plate-green' : 'text-muted'}>{n === 0 ? 'same' : `${formatDelta(n)}${suffix}`}</span>
  )

  return (
    <section>
      <h3 className="mb-2 text-[15px] text-muted">Compare two sessions</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Earlier</span>
          <select value={fromId} onChange={(e) => setFromId(e.target.value)} className={select}>
            {options.map((s) => (
              <option key={s.workoutId} value={s.workoutId}>
                {formatShortDate(s.date)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Later</span>
          <select value={toId} onChange={(e) => setToId(e.target.value)} className={select}>
            {options.map((s) => (
              <option key={s.workoutId} value={s.workoutId}>
                {formatShortDate(s.date)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!comparison ? (
        <p className="mt-3 text-[15px] text-muted">Pick two different sessions.</p>
      ) : (
        <table className="mt-4 w-full text-left tabular-nums">
          <thead>
            <tr className="text-[13px] text-muted">
              <th className="pb-2 font-normal">Set</th>
              <th className="pb-2 font-normal">{formatShortDate(comparison.before.date)}</th>
              <th className="pb-2 font-normal">{formatShortDate(comparison.after.date)}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.pairs.map((p) => (
              <tr key={p.setNumber} className="border-t border-iron-3">
                <td className="py-2 text-muted">{p.setNumber}</td>
                <td className="py-2">{p.before ? setText(p.before) : '–'}</td>
                <td className="py-2">{p.after ? setText(p.after) : '–'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-[15px]">
            {loaded && (
              <tr className="border-t border-iron-3">
                <th scope="row" className="pt-3 pb-1 font-normal text-muted">Top weight</th>
                <td className="pt-3 pb-1">{formatKg(comparison.before.topKg)} kg</td>
                <td className="pt-3 pb-1">
                  {formatKg(comparison.after.topKg)} kg {change(comparison.change.topKg, ' kg')}
                </td>
              </tr>
            )}
            <tr className={loaded ? '' : 'border-t border-iron-3'}>
              <th scope="row" className={`font-normal text-muted ${loaded ? 'py-1' : 'pt-3 pb-1'}`}>Total reps</th>
              <td className={loaded ? 'py-1' : 'pt-3 pb-1'}>{comparison.before.totalReps}</td>
              <td className={loaded ? 'py-1' : 'pt-3 pb-1'}>
                {comparison.after.totalReps} {change(comparison.change.totalReps, '')}
              </td>
            </tr>
            {loaded && (
            <tr>
              <th scope="row" className="py-1 font-normal text-muted">Volume</th>
              <td className="py-1">{formatInt(comparison.before.volumeKg)} kg</td>
              <td className="py-1">
                {formatInt(comparison.after.volumeKg)} kg {change(comparison.change.volumeKg, ' kg')}
              </td>
            </tr>
            )}
            {comparison.after.estimated1RM > 0 && (
              <tr>
                <th scope="row" className="py-1 font-normal text-muted">Est. 1RM</th>
                <td className="py-1">{formatKg(comparison.before.estimated1RM)} kg</td>
                <td className="py-1">
                  {formatKg(comparison.after.estimated1RM)} kg {change(comparison.change.estimated1RM, ' kg')}
                </td>
              </tr>
            )}
          </tfoot>
        </table>
      )}
    </section>
  )
}
