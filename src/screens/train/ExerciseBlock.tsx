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

  const name = exercisesById.get(entry.exerciseId)?.name ?? 'Removed exercise'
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
    <section className="rounded-xl bg-iron-2 px-4 pt-3.5 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[18px] font-semibold">{name}</h3>
          <p className="mt-0.5 text-[14px] text-muted">
            {!ready
              ? ' '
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
              className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] tabular-nums ${
                pickingRest ? 'bg-chalk font-semibold text-iron' : 'bg-iron text-chalk'
              }`}
            >
              <Timer size={16} aria-hidden="true" />
              {formatRest(rest)}
            </button>
          )}
        <button
          type="button"
          onClick={() => (confirmRemove ? onRemove() : setConfirmRemove(true))}
          onBlur={() => setConfirmRemove(false)}
          aria-label={confirmRemove ? `Confirm removing ${name}` : `Remove ${name}`}
          className={`-mr-1.5 flex h-9 shrink-0 items-center justify-center rounded-full ${
            confirmRemove ? 'bg-plate-red px-3 text-[14px] font-semibold' : 'w-9 text-muted'
          }`}
        >
          {confirmRemove ? 'Remove' : <Trash2 size={18} />}
        </button>
        </div>
      </div>

      {live && pickingRest && (
        <div className="mt-3 rounded-lg bg-iron px-3 py-3">
          <p className="mb-2 text-[14px] text-muted">Rest after each set of {name}. Remembered for next time.</p>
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
                className={`min-w-[56px] rounded-full px-3 py-2 text-[15px] tabular-nums ${
                  seconds === rest ? 'bg-chalk font-semibold text-iron' : 'bg-iron-2'
                }`}
              >
                {formatRest(seconds)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-[44px_1fr_1fr_44px] items-center gap-x-2 gap-y-2" role="table" aria-label={`${name} sets`}>
        <span className="text-center text-[13px] text-muted" role="columnheader">Set</span>
        <span className="pl-1 text-[13px] text-muted" role="columnheader">kg</span>
        <span className="pl-1 text-[13px] text-muted" role="columnheader">Reps</span>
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

      <div className="mt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChange({ ...entry, sets: [...entry.sets, nextSet(entry.sets, previous)] })}
          className="-ml-1 flex items-center gap-1.5 rounded-full px-2 py-2 text-[15px] font-medium"
        >
          <Plus size={18} aria-hidden="true" /> Add set
        </button>
        {totalReps > 0 ? (
          <p className="text-right leading-tight" aria-live="polite">
            <span className="block text-[15px]">
              <span className="font-semibold tabular-nums">{totalReps} reps</span>{' '}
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
          entry.sets.length > 0 && <span className="text-[13px] text-muted">Tap a set number for warmup</span>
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
  const input =
    'w-full min-w-0 rounded-lg bg-iron px-3 py-2.5 text-[17px] tabular-nums outline-none placeholder:text-muted/50 focus:ring-1 focus:ring-muted'
  return (
    <>
      <button
        type="button"
        role="cell"
        onClick={() => onChange({ ...set, warmup: !set.warmup })}
        aria-label={
          set.warmup
            ? 'Warmup set, tap to make it a working set'
            : `Set ${label}${pr ? ', personal record' : ''}, tap to mark as warmup`
        }
        className={`numeral mx-auto flex size-9 items-center justify-center rounded-full ${
          set.warmup
            ? 'bg-plate-yellow/15 text-[17px] text-plate-yellow'
            : pr
              ? 'animate-pr-pop bg-plate-green text-[13px] text-iron'
              : 'text-[17px] text-chalk'
        }`}
      >
        {pr ? 'PR' : label}
      </button>
      <input
        role="cell"
        type="text"
        inputMode="decimal"
        aria-label="Weight in kg"
        value={set.kg}
        placeholder={hint && hint.kg > 0 ? formatKg(hint.kg) : '0'}
        onChange={(e) => onChange({ ...set, kg: e.target.value })}
        className={input}
      />
      <input
        role="cell"
        type="text"
        inputMode="numeric"
        aria-label="Reps"
        value={set.reps}
        placeholder={hint ? String(hint.reps) : ''}
        onChange={(e) => onChange({ ...set, reps: e.target.value })}
        className={input}
      />
      {logged || !hint ? (
        <button
          type="button"
          role="cell"
          onClick={onRemove}
          aria-label="Delete set"
          className="flex size-11 items-center justify-center text-muted"
        >
          <X size={18} />
        </button>
      ) : (
        <button
          type="button"
          role="cell"
          onClick={() => onChange(fillFromHint(set, hint))}
          aria-label="Same as last time"
          className="flex size-11 items-center justify-center rounded-full text-plate-green"
        >
          <Check size={22} strokeWidth={2.5} />
        </button>
      )}
    </>
  )
}
