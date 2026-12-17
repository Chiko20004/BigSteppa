import { Plus } from 'lucide-react'
import { haptic } from '../../lib/haptics'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { useNow } from '../../hooks/useNow'
import { parseNumber } from '../../logic/goalsForm'
import {
  draftsFromEntries,
  entriesFromDrafts,
  elapsedClock,
  minutesSince,
  withoutEmpty,
  type EntryDraft,
} from '../../logic/workoutEditor'
import { strongestPerExercise, workoutStats, type PRHit } from '../../logic/prs'
import { deleteWorkout, finishGymWorkout, saveWorkout } from '../../lib/workouts'
import type { GymWorkout } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'
import { ExercisePickerSheet } from '../exercises/ExercisePickerSheet'
import { ExerciseBlock } from './ExerciseBlock'
import { RestBar } from './RestBar'

let keyCounter = 0
const newKey = () => `entry-${++keyCounter}`

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Typing saves on its own after a short pause, so nothing is lost if the app closes. */
const SAVE_DELAY_MS = 700

/**
 * A gym session: live while in progress (no duration yet), or a past one
 * being edited.
 */
export function WorkoutEditorSheet({ workout, onClose }: { workout: GymWorkout; onClose: () => void }) {
  const { uid, today } = useAppData()
  const { startRest, stopRest, showSummary } = useWorkoutLauncher()
  const inProgress = workout.durationMin === null
  const [drafts, setDrafts] = useState<EntryDraft[]>(() => draftsFromEntries(workout.entries, newKey))
  const [date, setDate] = useState(workout.date)
  const [duration, setDuration] = useState(workout.durationMin === null ? '' : String(workout.durationMin))
  const [picking, setPicking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const now = useNow(1000)

  const current = useMemo<GymWorkout>(() => {
    const minutes = parseNumber(duration)
    return {
      ...workout,
      date,
      durationMin: inProgress
        ? null
        : typeof minutes === 'number' && Number.isInteger(minutes) && minutes >= 1 && minutes <= 600
          ? minutes
          : workout.durationMin,
      entries: entriesFromDrafts(drafts),
    }
  }, [workout, inProgress, date, duration, drafts])

  // Debounced autosave, flushed when the sheet closes. `done` stops a late save
  // from undoing a finish or a delete.
  const pending = useRef<GymWorkout | null>(null)
  const done = useRef(false)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    pending.current = current
    const timer = window.setTimeout(() => {
      if (!done.current && pending.current) saveWorkout(uid, pending.current)
      pending.current = null
    }, SAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [uid, current])
  useEffect(
    () => () => {
      if (!done.current && pending.current) saveWorkout(uid, pending.current)
    },
    [uid],
  )

  // Record sets reported by each exercise, for the summary.
  const [prsByEntry, setPrsByEntry] = useState<Record<string, PRHit[]>>({})
  const reportPRs = useCallback(
    (key: string, hits: PRHit[]) =>
      setPrsByEntry((m) => (JSON.stringify(m[key] ?? []) === JSON.stringify(hits) ? m : { ...m, [key]: hits })),
    [],
  )

  const updateEntry = useCallback(
    (next: EntryDraft) => setDrafts((ds) => ds.map((d) => (d.key === next.key ? next : d))),
    [],
  )

  function finish() {
    haptic()
    done.current = true
    stopRest()
    finishGymWorkout(uid, current)
    const stats = workoutStats(withoutEmpty(current.entries))
    if (stats.sets > 0) {
      showSummary({
        durationMin: minutesSince(workout.startedAt, Date.now()),
        stats,
        prs: strongestPerExercise(drafts.flatMap((d) => prsByEntry[d.key] ?? [])),
      })
    }
    onClose()
  }

  function remove() {
    done.current = true
    stopRest()
    deleteWorkout(uid, workout.id, inProgress)
    onClose()
  }

  const stats = workoutStats(withoutEmpty(current.entries))

  return (
    <>
      <Sheet
        title={inProgress ? 'Workout' : 'Edit workout'}
        onClose={onClose}
        aside={
          inProgress && (
            <span className="flex items-center gap-2 rounded-full bg-iron-2 py-1.5 pr-3.5 pl-3" aria-label="Elapsed time">
              <span aria-hidden="true" className="animate-live size-2 rounded-full bg-plate-red" />
              <span className="numeral text-[22px]">{elapsedClock(workout.startedAt, now)}</span>
            </span>
          )
        }
        footer={
          inProgress ? (
            <>
              <RestBar />
              <PrimaryButton onClick={finish}>
                {stats.sets === 0
                  ? 'Finish workout'
                  : `Finish workout, ${stats.sets} ${stats.sets === 1 ? 'set' : 'sets'}`}
              </PrimaryButton>
            </>
          ) : (
            <PrimaryButton onClick={onClose}>Done</PrimaryButton>
          )
        }
      >
        {inProgress ? (
          <dl className="grid grid-cols-3 gap-2">
            {[
              { label: 'Started', value: clock.format(workout.startedAt) },
              { label: 'Sets', value: String(stats.sets) },
              { label: 'Volume kg', value: stats.volumeKg.toLocaleString('en-GB') },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-iron-3 px-3 py-2.5">
                <dt className="label text-[11px]">{s.label}</dt>
                <dd className="numeral mt-1 text-[24px]">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Field label="Date">
              <input
                type="date"
                value={date}
                max={today}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                className="h-[54px] w-full rounded-2xl bg-iron-2 px-4 text-[17px] [color-scheme:dark]"
              />
            </Field>
            <Field label="Duration">
              <NumberInput value={duration} onChange={setDuration} suffix="min" />
            </Field>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3">
          {drafts.map((entry) => (
            <ExerciseBlock
              key={entry.key}
              entry={entry}
              workout={current}
              onChange={updateEntry}
              onRemove={() => setDrafts((ds) => ds.filter((d) => d.key !== entry.key))}
              live={inProgress}
              onSetLogged={inProgress ? startRest : () => {}}
              onPRs={reportPRs}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPicking(true)}
          className={`press mt-4 flex w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-iron-4 font-bold ${
            drafts.length === 0 ? 'py-12 text-[18px]' : 'py-4'
          }`}
        >
          <Plus size={20} aria-hidden="true" /> {drafts.length === 0 ? 'Add your first exercise' : 'Add exercise'}
        </button>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
            onBlur={() => setConfirmDelete(false)}
            className={`rounded-full px-5 py-2.5 text-[15px] ${
              confirmDelete ? 'bg-plate-red font-semibold' : 'text-faint underline underline-offset-4'
            }`}
          >
            {confirmDelete
              ? inProgress
                ? 'Tap again to discard'
                : 'Tap again to delete for good'
              : inProgress
                ? 'Discard workout'
                : 'Delete workout'}
          </button>
        </div>
      </Sheet>

      {picking && (
        <ExercisePickerSheet
          exclude={drafts.map((d) => d.exerciseId)}
          onClose={() => setPicking(false)}
          onPick={(exercise) => {
            setDrafts((ds) => [...ds, { key: newKey(), exerciseId: exercise.id, sets: [], pending: true }])
            setPicking(false)
          }}
        />
      )}
    </>
  )
}
