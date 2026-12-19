import { ChevronDown, ListMusic, Plus, SkipBack, SkipForward, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { HOME_GYM } from '../../app/config'
import { useLibrary } from '../../app/Library'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { useNow } from '../../hooks/useNow'
import { beep } from '../../lib/beep'
import { setExerciseRest } from '../../lib/exercises'
import { haptic } from '../../lib/haptics'
import { deleteWorkout, saveWorkout } from '../../lib/workouts'
import { parseNumber } from '../../logic/goalsForm'
import { sessionLabel } from '../../logic/home'
import { setlists, suggestSet, type Suggestion } from '../../logic/music'
import { bestsBefore, findPRs } from '../../logic/prs'
import { formatClock, formatRest, REST_PRESETS, REST_STEP_SECONDS, restFor, secondsLeft } from '../../logic/restTimer'
import { elapsedClock, previousSets } from '../../logic/workoutEditor'
import type { ExerciseEntry, GymWorkout, WorkSet } from '../../model/types'
import { Cover, Vinyl } from '../../ui/Cover'
import { setText } from '../../ui/format'
import { SectionTitle } from '../../ui/music'
import { Stage } from '../../ui/Stage'
import { ExercisePickerSheet } from '../exercises/ExercisePickerSheet'

/**
 * The session being recorded, as a music player. One exercise at a time:
 * type what you did (or nothing, to take the suggestion) and hit record. The
 * rest runs on the record while the sleeve slides aside.
 */
export function NowPlayingSheet({
  workout,
  onClose,
  onWrap,
}: {
  workout: GymWorkout
  onClose: () => void
  onWrap: (finished: GymWorkout) => void
}) {
  const { uid, exercisesById, settings } = useAppData()
  const { all, done, coverFor } = useLibrary()
  const { rest, startRest, adjustRest, stopRest } = useWorkoutLauncher()
  const now = useNow(250)

  // Rows left empty by the old editor aren't sets: drop them.
  const [entries, setEntries] = useState<ExerciseEntry[]>(() =>
    workout.entries.map((e) => ({ ...e, sets: e.sets.filter((s) => s.reps > 0) })),
  )
  const [cur, setCur] = useState(() => {
    // Back to the last exercise you logged something on.
    const i = workout.entries.findLastIndex((e) => e.sets.length > 0)
    return Math.max(0, i)
  })
  const [kg, setKg] = useState('')
  const [reps, setReps] = useState('')
  const [warmupChoice, setWarmupChoice] = useState<boolean | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [picking, setPicking] = useState(false)
  const [slap, setSlap] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const kgInput = useRef<HTMLInputElement>(null)

  const current: GymWorkout = useMemo(() => ({ ...workout, entries }), [workout, entries])
  const firstSave = useRef(true)
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false
      return
    }
    saveWorkout(uid, current)
  }, [uid, current])

  const vol = done.length + 1
  const entry = entries[cur]
  const exercise = entry ? exercisesById.get(entry.exerciseId) : undefined
  const logged = entry?.sets ?? []
  // Last time's sets for everything queued. Worked out when the queue changes,
  // not on every tick of the clock.
  const previousByExercise = useMemo(
    () => new Map(entries.map((e) => [e.exerciseId, previousSets(all, e.exerciseId, workout)])),
    [all, entries, workout],
  )
  const previous = (entry && previousByExercise.get(entry.exerciseId)) || []
  const planned = Math.max(previous.length || 1, logged.length + 1)
  const index = editing ?? logged.length
  const suggestion: Suggestion | null = entry ? suggestSet(previous, index, exercise?.equipment ?? 'barbell') : null
  const editingSet = editing !== null ? logged[editing] : undefined
  const warmup = warmupChoice ?? editingSet?.warmup ?? suggestion?.warmup ?? false
  const prs = useMemo(
    () => (entry ? findPRs(entry.sets, bestsBefore(all, entry.exerciseId, workout)) : new Map<number, unknown>()),
    [all, entry, workout],
  )
  const restSeconds = restFor(exercise, settings.restSeconds)
  const left = rest ? secondsLeft(rest.endsAt, now) : 0
  const resting = rest !== null && editing === null
  const over = rest !== null && left === 0
  const working = (s: WorkSet) => !s.warmup && s.reps > 0
  const totalSets = entries.reduce((n, e) => n + e.sets.filter(working).length, 0)

  // A beep when the rest is up (sound works once you've tapped record).
  const beeped = useRef<number | null>(null)
  useEffect(() => {
    if (rest && over && beeped.current !== rest.endsAt) {
      beeped.current = rest.endsAt
      beep()
    }
  }, [rest, over])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(t)
  }, [toast])

  function resetInputs() {
    setKg('')
    setReps('')
    setWarmupChoice(null)
    setEditing(null)
  }

  function jump(i: number) {
    setCur(i)
    resetInputs()
    setSlap(null)
  }

  function updateEntry(i: number, sets: WorkSet[]) {
    setEntries((es) => es.map((e, j) => (j === i ? { ...e, sets } : e)))
  }

  function record() {
    if (!entry) return
    const typedKg = parseNumber(kg)
    const typedReps = parseNumber(reps)
    const set: WorkSet = {
      kg: typeof typedKg === 'number' ? Math.round(typedKg * 100) / 100 : (editingSet?.kg ?? suggestion?.kg ?? 0),
      reps: typeof typedReps === 'number' ? Math.round(typedReps) : (editingSet?.reps ?? suggestion?.reps ?? 0),
      warmup,
    }
    if (set.reps <= 0 || set.kg < 0) {
      document.getElementById('np-reps')?.focus()
      return
    }
    haptic()
    const sets = editing !== null ? logged.map((s, i) => (i === editing ? set : s)) : [...logged, set]
    updateEntry(cur, sets)
    const wasEditing = editing !== null
    resetInputs()
    if (wasEditing) return
    const hits = findPRs(sets, bestsBefore(all, entry.exerciseId, workout))
    if (hits.has(sets.length - 1)) {
      const name = `${exercise?.name ?? 'Exercise'} ${setText(set)}`
      setSlap(name)
      setToast(name)
    }
    startRest(restSeconds)
  }

  function removeSet(i: number) {
    updateEntry(
      cur,
      logged.filter((_, j) => j !== i),
    )
    resetInputs()
  }

  function nextAfterRest() {
    stopRest()
    setSlap(null)
    // Done with this exercise: move on to the next one in the queue.
    if (logged.length >= previous.length && previous.length > 0 && cur < entries.length - 1) jump(cur + 1)
  }

  function cycleRest() {
    if (!entry) return
    const i = REST_PRESETS.indexOf(restSeconds as (typeof REST_PRESETS)[number])
    const next = REST_PRESETS[(i + 1) % REST_PRESETS.length] ?? 120
    setExerciseRest(uid, entry.exerciseId, next === settings.restSeconds ? null : next)
  }

  function queueUp(from: GymWorkout) {
    haptic()
    setEntries(from.entries.map((e) => ({ exerciseId: e.exerciseId, sets: [], note: null })).filter((e, i, list) => list.findIndex((x) => x.exerciseId === e.exerciseId) === i))
    jump(0)
  }

  function wrap() {
    haptic()
    stopRest()
    onWrap(current)
  }

  const cover = coverFor(current, vol)
  const queueTitle = entries.length > 0 ? sessionLabel(current, exercisesById) : null

  return (
    <Stage label="Workout" onClose={onClose} tint={cover.kind === 'legs' ? '#39322a' : 'var(--color-red-deep)'}>
      {toast && (
        <div
          role="status"
          className="animate-drop fixed inset-x-3 top-[calc(var(--safe-top)+10px)] z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-plate-red px-4 py-3 font-bold text-iron shadow-[0_18px_40px_-10px_rgb(0_0_0/0.8)]"
        >
          <span className="goth text-[22px]">New single</span>
          <span className="text-[14px]">{toast}, heaviest ever</span>
        </div>
      )}

      <div className="grid grid-cols-[44px_1fr_44px] items-center">
        <button type="button" onClick={onClose} aria-label="Minimize" className="flex size-11 items-center justify-center rounded-full active:bg-iron-2">
          <ChevronDown size={26} />
        </button>
        <div className="text-center">
          <p className="flex items-center justify-center gap-2 text-[15px] font-bold">
            <span aria-hidden="true" className="animate-live size-2 rounded-full bg-plate-red" />
            Recording at {HOME_GYM}
          </p>
          <p className="text-[13px] font-semibold text-muted tabular-nums">{elapsedClock(workout.startedAt, now)}</p>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('up-next')?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="Up next"
          className="flex size-11 items-center justify-center rounded-full active:bg-iron-2"
        >
          <ListMusic size={24} />
        </button>
      </div>

      {/* The sleeve. During rest it slides aside and the record counts down. */}
      <div className="relative mx-auto mt-4 w-full max-w-[min(330px,34vh)]">
        <div
          className={`relative z-20 transition-transform duration-500 ease-[var(--ease-snap)] ${
            resting ? '-translate-x-[26%] scale-[.86] -rotate-3' : ''
          }`}
        >
          <Cover spec={cover} />
          {slap && (
            <div className="sticker animate-slap top-[6%] -right-[3%] w-[36%] p-[10%] text-[clamp(11px,3.4vw,14px)]">
              <span>
                New single
                <small className="mt-0.5 block text-[0.78em] font-semibold">{slap}</small>
              </span>
            </div>
          )}
        </div>
        <Vinyl
          spinning={resting && !over}
          className={`absolute top-[4%] left-[4%] z-10 w-[92%] transition-transform duration-700 ease-[var(--ease-snap)] ${
            resting ? 'translate-x-[26%]' : ''
          }`}
        />
        {resting && (
          <div role="timer" aria-live={over ? 'assertive' : 'off'} className="pointer-events-none absolute top-1/2 right-[2%] z-30 w-[34%] -translate-y-1/2 text-center">
            <p className={`display text-[40px] [text-shadow:0_2px_12px_#000] ${over ? 'text-plate-red' : 'text-chalk'}`}>
              {over ? 'Go' : formatClock(left)}
            </p>
            <p className="label text-chalk">{over ? 'Next take' : 'Rest'}</p>
          </div>
        )}
      </div>

      {!entry ? (
        <QueueUp onQueue={queueUp} onPick={() => setPicking(true)} />
      ) : (
        <>
          <div className="mt-6 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[28px] leading-[1.05] font-extrabold [font-stretch:85%]">{exercise?.name ?? 'Removed exercise'}</h2>
              <p className="mt-1.5 text-[15px] text-muted">
                {editing !== null ? `Fixing set ${editing + 1}` : `Set ${Math.min(logged.length + 1, planned)} of ${planned}`}
              </p>
              {previous.length > 0 && (
                <p className="text-[15px] text-muted">Last time {previous.filter(working).map(setText).join(', ')}</p>
              )}
            </div>
            <button
              type="button"
              onClick={cycleRest}
              aria-label={`Rest ${formatRest(restSeconds)}. Tap to change`}
              className="press flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[14px] font-bold tabular-nums"
            >
              <Timer size={15} strokeWidth={2.4} aria-hidden="true" />
              {formatRest(restSeconds)}
            </button>
          </div>

          <div className="mt-4 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: planned }, (_, i) => {
              const s = logged[i]
              const cls = s
                ? prs.has(i)
                  ? 'bg-plate-red'
                  : s.warmup
                    ? 'bg-[repeating-linear-gradient(135deg,rgb(242_235_221/0.55)_0_3px,transparent_3px_6px)]'
                    : 'bg-chalk'
                : i === index
                  ? 'animate-live bg-chalk/40'
                  : 'bg-white/15'
              return <span key={i} className={`h-[5px] flex-1 rounded-full ${cls}`} />
            })}
          </div>

          {resting ? (
            <>
              <div className="mt-5 flex justify-center gap-2.5">
                {!over && (
                  <>
                    <button type="button" onClick={() => adjustRest(-REST_STEP_SECONDS)} aria-label="15 seconds less" className="press h-[52px] min-w-[72px] rounded-full bg-white/10 px-4 font-extrabold">
                      −15
                    </button>
                    <button type="button" onClick={() => adjustRest(REST_STEP_SECONDS)} aria-label="15 seconds more" className="press h-[52px] min-w-[72px] rounded-full bg-white/10 px-4 font-extrabold">
                      +15
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={nextAfterRest}
                  className={`press h-[52px] min-w-[72px] rounded-full px-5 font-extrabold ${over ? 'bg-chalk text-iron' : 'bg-white/10'}`}
                >
                  {over ? 'Next set' : 'Skip'}
                </button>
              </div>
              <p className="mt-2.5 text-center text-[13px] text-muted">
                {over ? 'Rest is over. Step up.' : suggestion ? `Up next: ${setText(suggestion)}` : 'Up next: your next set'}
              </p>
            </>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
                <label className="flex flex-col rounded-2xl bg-white/[0.07] px-3.5 pt-2.5 pb-2 focus-within:bg-white/[0.12]">
                  <span className="text-[12px] font-semibold text-muted">kg</span>
                  <input
                    ref={kgInput}
                    inputMode="decimal"
                    autoComplete="off"
                    value={kg}
                    onChange={(e) => setKg(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && record()}
                    placeholder={editingSet ? String(editingSet.kg) : suggestion && suggestion.kg > 0 ? String(suggestion.kg) : '0'}
                    aria-label="Weight in kg"
                    className="numeral w-full min-w-0 bg-transparent text-[40px] outline-none placeholder:text-chalk/30"
                  />
                </label>
                <label className="flex flex-col rounded-2xl bg-white/[0.07] px-3.5 pt-2.5 pb-2 focus-within:bg-white/[0.12]">
                  <span className="text-[12px] font-semibold text-muted">Reps</span>
                  <input
                    id="np-reps"
                    inputMode="numeric"
                    autoComplete="off"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && record()}
                    placeholder={editingSet ? String(editingSet.reps) : suggestion ? String(suggestion.reps) : ''}
                    aria-label="Reps"
                    className="numeral w-full min-w-0 bg-transparent text-[40px] outline-none placeholder:text-chalk/30"
                  />
                </label>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setWarmupChoice(!warmup)}
                  aria-pressed={warmup}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold ${warmup ? 'bg-plate-yellow text-iron' : 'bg-white/10 text-muted'}`}
                >
                  Warmup
                </button>
                {editing !== null && (
                  <span className="flex gap-2">
                    <button type="button" onClick={() => removeSet(editing)} className="rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-bold text-plate-red">
                      Delete set
                    </button>
                    <button type="button" onClick={resetInputs} className="rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-bold">
                      Cancel
                    </button>
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center">
                <button
                  type="button"
                  onClick={() => jump(cur - 1)}
                  disabled={cur === 0}
                  aria-label="Previous exercise"
                  className="flex size-14 items-center justify-center justify-self-center rounded-full active:bg-white/10 disabled:opacity-25"
                >
                  <SkipBack size={30} fill="currentColor" strokeWidth={1} />
                </button>
                <button
                  type="button"
                  onClick={record}
                  aria-label={editing !== null ? 'Save set' : 'Log set'}
                  className="press flex size-[88px] items-center justify-center rounded-full bg-chalk shadow-[0_12px_34px_-8px_rgb(0_0_0/0.8)]"
                >
                  <span className="size-[34px] rounded-full bg-plate-red shadow-[0_0_0_5px_rgb(227_23_28/0.18)]" />
                </button>
                <button
                  type="button"
                  onClick={() => jump(cur + 1)}
                  disabled={cur >= entries.length - 1}
                  aria-label="Next exercise"
                  className="flex size-14 items-center justify-center justify-self-center rounded-full active:bg-white/10 disabled:opacity-25"
                >
                  <SkipForward size={30} fill="currentColor" strokeWidth={1} />
                </button>
              </div>
              <p className="mt-2.5 min-h-[18px] text-center text-[13px] text-muted">
                {editing !== null
                  ? 'Change the numbers, then tap record to save'
                  : suggestion
                    ? `Tap record to log ${warmup ? 'a warmup, ' : ''}${setText(suggestion)}${suggestion.up ? ', a step up since you hit your reps last time' : ''}, or type what you did`
                    : 'First time on this one: type what you did, then tap record'}
              </p>
            </>
          )}

          {/* Sets like synced lyrics: done ones dim, the one you're on bright. */}
          <div className="mt-7" aria-label="Sets">
            {logged.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setEditing(i)
                  setKg('')
                  setReps('')
                  setWarmupChoice(null)
                  stopRest()
                  kgInput.current?.focus()
                }}
                className={`block w-full py-0.5 text-left text-[24px] leading-tight font-extrabold [font-stretch:80%] ${
                  editing === i ? 'text-chalk' : i === logged.length - 1 ? 'text-chalk/55' : 'text-chalk/30'
                }`}
              >
                {s.warmup && <span className="mr-1.5 align-[3px] text-[15px] font-bold text-chalk/35">Warmup</span>}
                {setText(s)}
                {prs.has(i) && <span className="text-plate-red"> New single</span>}
              </button>
            ))}
            {editing === null && (
              <p className="py-0.5 text-[24px] leading-tight font-extrabold text-chalk [font-stretch:80%]">
                {warmup && <span className="mr-1.5 align-[3px] text-[15px] font-bold text-chalk/50">Warmup</span>}
                {suggestion ? setText(suggestion) : 'Your set'}
                {suggestion?.up && <span className="ml-2 align-[3px] text-[14px] font-semibold text-muted">Step up</span>}
              </p>
            )}
            {Array.from({ length: Math.max(0, planned - logged.length - 1) }, (_, k) => {
              const s = suggestSet(previous, logged.length + 1 + k, exercise?.equipment ?? 'barbell')
              return (
                <p key={k} className="py-0.5 text-[24px] leading-tight font-extrabold text-chalk/25 [font-stretch:80%]">
                  {s ? setText(s) : '…'}
                </p>
              )
            })}
          </div>
        </>
      )}

      <div id="up-next" className="scroll-mt-4">
        <SectionTitle title="Up next" note={queueTitle ? `${entries.length} ${entries.length === 1 ? 'track' : 'tracks'}` : undefined} />
        <ol>
          {entries.map((e, i) => {
            const n = e.sets.filter(working).length
            const prev = (previousByExercise.get(e.exerciseId) ?? []).filter(working)
            return (
              <li key={`${e.exerciseId}-${i}`} className="flex items-center border-b border-white/[0.08]">
                <button type="button" onClick={() => jump(i)} className="grid min-w-0 flex-1 grid-cols-[30px_1fr] items-center gap-3 py-3 text-left">
                  <span className={`numeral text-[16px] ${i === cur ? 'text-plate-red' : 'text-faint'}`}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{exercisesById.get(e.exerciseId)?.name ?? 'Removed exercise'}</span>
                    <span className="block truncate text-[13px] text-muted">
                      {n > 0 ? `${n} ${n === 1 ? 'set' : 'sets'} logged` : prev.length ? `Last time ${prev.map(setText).join(', ')}` : 'New to you'}
                    </span>
                  </span>
                </button>
                {e.sets.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEntries((es) => es.filter((_, j) => j !== i))
                      if (cur >= i && cur > 0) setCur(cur - 1)
                    }}
                    aria-label={`Remove ${exercisesById.get(e.exerciseId)?.name ?? 'exercise'}`}
                    className="flex size-10 items-center justify-center text-faint"
                  >
                    <X size={18} />
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        <button type="button" onClick={() => setPicking(true)} className="flex w-full items-center gap-2.5 py-3.5 font-bold text-muted">
          <Plus size={18} aria-hidden="true" /> Add exercise
        </button>
      </div>

      <button
        type="button"
        onClick={wrap}
        disabled={totalSets === 0}
        className="press mt-6 h-[58px] w-full rounded-full bg-chalk text-[17px] font-extrabold text-iron disabled:opacity-40"
      >
        {totalSets === 0 ? 'Log a set to release it' : `Wrap the session, ${totalSets} ${totalSets === 1 ? 'set' : 'sets'}`}
      </button>
      <button
        type="button"
        onClick={() => {
          if (!confirmDiscard) return setConfirmDiscard(true)
          stopRest()
          deleteWorkout(uid, workout.id, true)
          onClose()
        }}
        onBlur={() => setConfirmDiscard(false)}
        className={`mx-auto mt-4 block rounded-full px-5 py-2.5 text-[14px] ${confirmDiscard ? 'bg-plate-red font-bold text-iron' : 'text-faint underline underline-offset-4'}`}
      >
        {confirmDiscard ? 'Tap again to scrap it' : 'Scrap this session'}
      </button>

      {picking && (
        <ExercisePickerSheet
          exclude={entries.map((e) => e.exerciseId)}
          onClose={() => setPicking(false)}
          onPick={(ex) => {
            setEntries((es) => [...es, { exerciseId: ex.id, sets: [], note: null }])
            setPicking(false)
            jump(entries.length)
          }}
        />
      )}
    </Stage>
  )

}

/** Nothing queued yet: start from one of your recent setlists, or pick exercises. */
function QueueUp({ onQueue, onPick }: { onQueue: (w: GymWorkout) => void; onPick: () => void }) {
  const { exercisesById } = useAppData()
  const { done, coverFor } = useLibrary()
  const lists = setlists(done, exercisesById)
  return (
    <div className="mt-7">
      <h2 className="goth text-[30px]">Queue it up</h2>
      <p className="mt-1.5 text-[15px] text-muted">Run back one of your recent sessions, or build this one exercise by exercise.</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {lists.map((w, i) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onQueue(w)}
            className="press grid grid-cols-[56px_1fr] items-center gap-3.5 rounded-2xl bg-white/[0.06] p-2 pr-4 text-left"
          >
            <Cover spec={coverFor(w)} />
            <span className="min-w-0">
              <span className="block truncate font-bold">
                {sessionLabel(w, exercisesById)}
                {i === 0 && lists.length > 1 && <span className="ml-2 text-[12px] font-bold text-plate-red">Up next</span>}
              </span>
              <span className="block truncate text-[13px] text-muted">
                {w.entries.map((e) => exercisesById.get(e.exerciseId)?.name).filter(Boolean).join(', ')}
              </span>
            </span>
          </button>
        ))}
        <button type="button" onClick={onPick} className="press flex h-[54px] items-center justify-center gap-2 rounded-full bg-chalk font-extrabold text-iron">
          <Plus size={19} strokeWidth={2.6} aria-hidden="true" /> Add exercise
        </button>
      </div>
    </div>
  )
}
