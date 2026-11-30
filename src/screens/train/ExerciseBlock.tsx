import { Check, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveQuery } from '../../hooks/useLive'
import { workingSets } from '../../logic/progression'
import { bestsBefore, findPRs, type PRHit } from '../../logic/prs'
import { justLogged } from '../../logic/restTimer'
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
import { exerciseHistoryQuery } from '../../lib/workouts'
import type { GymWorkout, WorkSet } from '../../model/types'
import { formatKg } from '../../ui/format'

const setText = (s: WorkSet): string => (s.kg > 0 ? `${formatKg(s.kg)} × ${s.reps}` : `${s.reps} reps`)

interface ExerciseBlockProps {
  entry: EntryDraft
  workout: Pick<GymWorkout, 'id' | 'date' | 'startedAt'>
  onChange: (entry: EntryDraft) => void
  onRemove: () => void
  /** Called when a row goes from empty to logged (starts the rest timer). */
  onSetLogged: () => void
  /** This exercise's record sets right now, for the summary after the workout. */
  onPRs: (key: string, hits: PRHit[]) => void
}

/** All of an exercise's history, so records are checked against everything you've done. */
const HISTORY_LIMIT = 300

/** One exercise in a session: last time's sets, and a row per set this time. */
export function ExerciseBlock({ entry, workout, onChange, onRemove, onSetLogged, onPRs }: ExerciseBlockProps) {
  const { uid, exercisesById } = useAppData()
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
    if (before && justLogged(before, set)) onSetLogged()
    onChange({ ...entry, sets: entry.sets.map((s, j) => (j === i ? set : s)) })
  }
  const removeRow = (i: number) => onChange({ ...entry, sets: entry.sets.filter((_, j) => j !== i) })

  const labels = setLabels(entry.sets)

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
        {entry.sets.length > 0 && <span className="text-[13px] text-muted">Tap a set number for warmup</span>}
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
