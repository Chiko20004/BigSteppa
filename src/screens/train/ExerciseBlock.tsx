import { Check, Plus, Timer, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { workingSets } from '../../logic/progression'
import { bestsBefore, findPRs, type PRHit } from '../../logic/prs'
import { formatRest, justLogged, REST_PRESETS, restFor } from '../../logic/restTimer'
import {
  fillFromHint,
  hintFor,
  isLogged,
  nextSet,
  previousSets,
  setFromDraft,
  setLabels,
  startingSets,
  type EntryDraft,
  type SetDraft,
} from '../../logic/workoutEditor'
import { setExerciseRest } from '../../lib/exercises'
import { exerciseHistoryQuery } from '../../lib/workouts'
import type { GymWorkout, WorkSet } from '../../model/types'
import { formatDelta, formatKg } from '../../ui/format'
import { MuscleThumb } from '../../ui/MuscleMap'
import { musclesFor } from '../../data/exerciseMuscles'
import { haptic } from '../../lib/haptics'

const setText = (s: WorkSet): string => (s.kg > 0 ? `${formatKg(s.kg)} × ${s.reps}` : `${s.reps} reps`)

interface ExerciseBlockProps {
  entry: EntryDraft
  workout: Pick<GymWorkout, 'id' | 'date' | 'startedAt'>
  onChange: (entry: EntryDraft) => void
  onRemove: () => void
  /** A session in progress: shows the rest button. False when editing a past session. */
  live: boolean
  /** Called when a row goes from empty to logged, with this exercise's rest length. */
  onSetLogged: (restSeconds: number) => void
  /** This exercise's record sets right now, for the summary after the workout. */
  onPRs: (key: string, hits: PRHit[]) => void
}

/** All of an exercise's history, so records are checked against everything you've done. */
const HISTORY_LIMIT = 300

/** One exercise in a session: last time's sets, and a row per set this time. */
export function ExerciseBlock({ entry, workout, live, onChange, onRemove, onSetLogged, onPRs }: ExerciseBlockProps) {
  const { uid, exercisesById, settings } = useAppData()
  const [pickingRest, setPickingRest] = useState(false)
  const rest = restFor(exercisesById.get(entry.exerciseId), settings.restSeconds)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const history = useLiveQuery(`editorHistory/${uid}/${entry.exerciseId}`, () =>
    exerciseHistoryQuery(uid, entry.exerciseId, HISTORY_LIMIT),
  )
  const past = dataOr(history, [])
  const previous = previousSets(past, entry.exerciseId, workout)
  const ready = history.status !== 'loading'

  const sets = entry.sets.map(setFromDraft)
  const prs = findPRs(sets, bestsBefore(past, entry.exerciseId, workout))
  const hits: PRHit[] = [...prs].flatMap(([i, kinds]) => {
    const set = sets[i]
    return set ? [{ exerciseId: entry.exerciseId, set, kinds }] : []
  })
  const hitsKey = JSON.stringify(hits)
  useEffect(() => {
    onPRs(entry.key, JSON.parse(hitsKey) as PRHit[])
  }, [entry.key, hitsKey, onPRs])

  // A just-added exercise gets one row per set from last time, once that has loaded.
  useEffect(() => {
    if (entry.pending && ready) onChange({ ...entry, sets: startingSets(previous), pending: false })
  }, [entry, ready, previous, onChange])

  const exercise = exercisesById.get(entry.exerciseId)
  const name = exercise?.name ?? 'Removed exercise'
  const lastWorking = workingSets(previous)
  const setRow = (i: number, set: SetDraft) => {
    const before = entry.sets[i]
    if (before && justLogged(before, set)) onSetLogged(rest)
    onChange({ ...entry, sets: entry.sets.map((s, j) => (j === i ? set : s)) })
  }
  const removeRow = (i: number) => onChange({ ...entry, sets: entry.sets.filter((_, j) => j !== i) })

  const labels = setLabels(entry.sets)
  // Working sets only: warmups never count towards the total.
  const working = workingSets(sets)
  const totalReps = working.reduce((n, s) => n + s.reps, 0)
  const lastReps = lastWorking.reduce((n, s) => n + s.reps, 0)

  return (
    <section className="rounded-3xl bg-iron-2 px-4 pt-4 pb-3">
      <div className="flex items-start gap-3">
        {exercise && <MuscleThumb targets={musclesFor(exercise)} size={46} />}
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] leading-tight font-bold">{name}</h3>
          <p className="mt-1 text-[13.5px] leading-snug text-muted">
            {!ready
              ? ' '
              : lastWorking.length > 0
                ? `Last time ${lastWorking.map(setText).join(', ')}`
                : 'First time logging this one.'}
          </p>
        </div>
        <div className="-mr-1.5 flex shrink-0 items-center gap-1">
          {live && (
            <button
              type="button"
              onClick={() => setPickingRest((p) => !p)}
              aria-expanded={pickingRest}
              aria-label={`Rest ${rest === 0 ? 'off' : formatRest(rest)}. Change rest for ${name}`}
              className={`press flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold tabular-nums ${
                pickingRest ? 'bg-chalk text-iron' : 'bg-iron-3 text-chalk'
              }`}
            >
              <Timer size={15} strokeWidth={2.4} aria-hidden="true" />
              {formatRest(rest)}
            </button>
          )}
          <button
            type="button"
            onClick={() => (confirmRemove ? onRemove() : setConfirmRemove(true))}
            onBlur={() => setConfirmRemove(false)}
            aria-label={confirmRemove ? `Confirm removing ${name}` : `Remove ${name}`}
            className={`flex h-9 shrink-0 items-center justify-center rounded-full ${
              confirmRemove ? 'bg-plate-red px-3 text-[14px] font-semibold' : 'w-9 text-faint'
            }`}
          >
            {confirmRemove ? 'Remove' : <Trash2 size={18} />}
          </button>
        </div>
      </div>

      {live && pickingRest && (
        <div className="animate-rise mt-3 rounded-2xl bg-iron px-3 py-3">
          <p className="mb-2.5 text-[14px] text-muted">Rest after each set of {name}. Remembered for next time.</p>
          <div className="flex flex-wrap gap-2">
            {REST_PRESETS.map((seconds) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={seconds === rest}
                onClick={() => {
                  setExerciseRest(uid, entry.exerciseId, seconds)
                  setPickingRest(false)
                }}
                className={`press min-w-[56px] rounded-full px-3 py-2 text-[15px] font-semibold tabular-nums ${
                  seconds === rest ? 'bg-chalk text-iron' : 'bg-iron-3'
                }`}
              >
                {formatRest(seconds)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-[40px_1fr_1fr_44px] items-center gap-x-2 gap-y-2" role="table" aria-label={`${name} sets`}>
        <span className="label text-center text-[11px]" role="columnheader">Set</span>
        <span className="label pl-3 text-[11px]" role="columnheader">kg</span>
        <span className="label pl-3 text-[11px]" role="columnheader">Reps</span>
        <span />
        {entry.sets.map((set, i) => {
          const hint = hintFor(i, entry.sets, previous)
          return (
            <SetRow
              key={i}
              label={labels[i] ?? ''}
              pr={prs.has(i)}
              set={set}
              hint={hint}
              logged={isLogged(set)}
              onChange={(s) => setRow(i, s)}
              onRemove={() => removeRow(i)}
            />
          )
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            haptic()
            onChange({ ...entry, sets: [...entry.sets, nextSet(entry.sets, previous)] })
          }}
          className="press flex items-center gap-1.5 rounded-full bg-iron-3 py-2 pr-4 pl-3 text-[15px] font-semibold"
        >
          <Plus size={17} strokeWidth={2.6} aria-hidden="true" /> Add set
        </button>
        {totalReps > 0 ? (
          <p className="text-right leading-tight" aria-live="polite">
            <span className="block text-[15px]">
              <span className="numeral text-[20px]">{totalReps}</span> <span className="font-semibold">reps</span>{' '}
              <span className="text-muted">
                in {working.length} {working.length === 1 ? 'set' : 'sets'}
              </span>
            </span>
            {lastReps > 0 && (
              <span className={`block text-[13px] ${totalReps > lastReps ? 'text-plate-green' : 'text-muted'}`}>
                {totalReps > lastReps ? `${formatDelta(totalReps - lastReps)} vs last time` : `${lastReps} last time`}
              </span>
            )}
          </p>
        ) : (
          entry.sets.length > 0 && <span className="text-right text-[13px] text-muted">Tap a set number for warmup</span>
        )}
      </div>
    </section>
  )
}

function SetRow({
  label,
  pr,
  set,
  hint,
  logged,
  onChange,
  onRemove,
}: {
  label: string
  /** This set beats everything before it. */
  pr: boolean
  set: SetDraft
  hint: WorkSet | null
  logged: boolean
  onChange: (set: SetDraft) => void
  onRemove: () => void
}) {
  const input = `numeral h-12 w-full min-w-0 rounded-xl px-3 text-[22px] outline-none transition-colors placeholder:text-faint focus:bg-iron-4 ${
    logged ? 'bg-iron-3' : 'bg-iron'
  }`
  return (
    <>
      <div role="cell" className="flex justify-center">
        <button
          type="button"
          onClick={() => onChange({ ...set, warmup: !set.warmup })}
          aria-label={
            set.warmup
              ? 'Warmup set, tap to make it a working set'
              : `Set ${label}${pr ? ', personal record' : ''}, tap to mark as warmup`
          }
          className={`numeral flex size-9 items-center justify-center rounded-full transition-colors ${
            set.warmup
              ? 'bg-plate-yellow/15 text-[17px] text-plate-yellow'
              : pr
                ? 'animate-pr-pop bg-plate-green text-[14px] text-iron shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-plate-green)_25%,transparent)]'
                : logged
                  ? 'bg-chalk text-[17px] text-iron'
                  : 'border border-iron-4 text-[17px] text-muted'
          }`}
        >
          {pr ? 'PR' : label}
        </button>
      </div>
      <div role="cell">
        <input
          type="text"
          inputMode="decimal"
          aria-label="Weight in kg"
          value={set.kg}
          placeholder={hint && hint.kg > 0 ? formatKg(hint.kg) : '0'}
          onChange={(e) => onChange({ ...set, kg: e.target.value })}
          className={input}
        />
      </div>
      <div role="cell">
        <input
          type="text"
          inputMode="numeric"
          aria-label="Reps"
          value={set.reps}
          placeholder={hint ? String(hint.reps) : ''}
          onChange={(e) => onChange({ ...set, reps: e.target.value })}
          className={input}
        />
      </div>
      <div role="cell" className="flex justify-center">
        {logged || !hint ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Delete set"
            className="flex size-11 items-center justify-center text-faint"
          >
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              haptic()
              onChange(fillFromHint(set, hint))
            }}
            aria-label="Same as last time"
            className="press flex size-11 items-center justify-center rounded-full bg-plate-green/15 text-plate-green"
          >
            <Check size={22} strokeWidth={2.8} />
          </button>
        )}
      </div>
    </>
  )
}
