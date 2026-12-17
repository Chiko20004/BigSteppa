import type { ExerciseEntry, GymWorkout, LocalDate, Millis, WorkSet, Workout } from '../model/types'
import { isLocalDate } from './dates'
import { parseNumber } from './goalsForm'

// ─── Set drafts ──────────────────────────────────────────────────────────────
// While you type, kg and reps are kept as text ("82," is valid mid-typing on a
// French keyboard). They become numbers when saved.

export interface SetDraft {
  kg: string
  reps: string
  warmup: boolean
}

export interface EntryDraft {
  /** Local list key, never stored. */
  key: string
  exerciseId: string
  sets: SetDraft[]
  /** Just added: rows are created once last time's sets have loaded. */
  pending?: boolean
}

export const EMPTY_SET: SetDraft = { kg: '', reps: '', warmup: false }

export function draftFromSet(set: WorkSet): SetDraft {
  return { kg: set.kg === 0 ? '' : String(set.kg), reps: set.reps === 0 ? '' : String(set.reps), warmup: set.warmup }
}

/** Empty or unreadable fields count as 0 (0 kg = bodyweight; 0 reps = not done). */
export function setFromDraft(draft: SetDraft): WorkSet {
  const kg = parseNumber(draft.kg)
  const reps = parseNumber(draft.reps)
  return {
    kg: typeof kg === 'number' ? Math.round(kg * 100) / 100 : 0,
    reps: typeof reps === 'number' ? Math.round(reps) : 0,
    warmup: draft.warmup,
  }
}

export function draftsFromEntries(entries: readonly ExerciseEntry[], key: () => string): EntryDraft[] {
  return entries.map((e) => ({ key: key(), exerciseId: e.exerciseId, sets: e.sets.map(draftFromSet) }))
}

export function entriesFromDrafts(drafts: readonly EntryDraft[]): ExerciseEntry[] {
  return drafts.map((d) => ({ exerciseId: d.exerciseId, sets: d.sets.map(setFromDraft), note: null }))
}

/** For finishing: drops rows without reps and exercises left with no sets. */
export function withoutEmpty(entries: readonly ExerciseEntry[]): ExerciseEntry[] {
  return entries
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.reps > 0) }))
    .filter((e) => e.sets.length > 0)
}

/**
 * A new row is empty: last time's numbers show as hints instead of values, so
 * a set you skip is never logged by accident. It keeps last time's warmup flag.
 */
export function nextSet(current: readonly SetDraft[], previous: readonly WorkSet[]): SetDraft {
  return { ...EMPTY_SET, warmup: previous[current.length]?.warmup ?? false }
}

/** Rows for an exercise just added: one per set last time (warmups kept), or one row. */
export function startingSets(previous: readonly WorkSet[]): SetDraft[] {
  return previous.length > 0 ? previous.map((p) => ({ ...EMPTY_SET, warmup: p.warmup })) : [EMPTY_SET]
}

/**
 * The grey hint for a row: the same set last time, otherwise the nearest
 * filled-in row above it in this session.
 */
export function hintFor(
  index: number,
  current: readonly SetDraft[],
  previous: readonly WorkSet[],
): WorkSet | null {
  const fromLastTime = previous[index]
  if (fromLastTime) return fromLastTime
  for (let i = index - 1; i >= 0; i--) {
    const row = current[i]
    if (row) {
      const set = setFromDraft(row)
      if (set.reps > 0) return set
    }
  }
  return null
}

/** The ✓ button: fills empty fields from the hint ("same as last time"). */
export function fillFromHint(draft: SetDraft, hint: WorkSet | null): SetDraft {
  if (!hint) return draft
  return {
    ...draft,
    kg: draft.kg === '' && hint.kg > 0 ? String(hint.kg) : draft.kg,
    reps: draft.reps === '' ? String(hint.reps) : draft.reps,
  }
}

/** Row labels: "W" for warmups, working sets numbered 1, 2, 3… */
export function setLabels(sets: readonly SetDraft[]): string[] {
  let n = 0
  return sets.map((s) => (s.warmup ? 'W' : String(++n)))
}

/** A row counts as logged once it has reps. */
export const isLogged = (draft: SetDraft): boolean => setFromDraft(draft).reps > 0

// ─── Last time ───────────────────────────────────────────────────────────────

/**
 * Every set of an exercise from the most recent session before this one
 * (warmups included, in order), or [] if there's none.
 */
export function previousSets(
  history: readonly Workout[],
  exerciseId: string,
  current: Pick<Workout, 'id' | 'date' | 'startedAt'>,
): WorkSet[] {
  const earlier = history
    .filter((w): w is GymWorkout => w.type === 'gym' && w.id !== current.id)
    .filter((w) => w.date < current.date || (w.date === current.date && w.startedAt < current.startedAt))
    .sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt)
  for (const w of earlier) {
    const sets = w.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets)
    if (sets.length > 0) return sets
  }
  return []
}

// ─── Time ────────────────────────────────────────────────────────────────────

/** Whole minutes since the start, at least 1. */
export function minutesSince(startedAt: Millis, now: Millis): number {
  return Math.max(1, Math.round((now - startedAt) / 60_000))
}

/** A running stopwatch: "4:09", "38:12", "1:02:05". */
export function elapsedClock(startedAt: Millis, now: Millis): string {
  const total = Math.max(0, Math.floor((now - startedAt) / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** 32 → "32 min", 65 → "1 h 05". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

// ─── Sport sessions ──────────────────────────────────────────────────────────

export const SPORT_SUGGESTIONS = [
  'Running',
  'Football',
  'Basketball',
  'Cycling',
  'Swimming',
  'Padel',
  'Tennis',
  'Boxing',
  'Walking',
] as const

export interface SportForm {
  activity: string
  date: string
  durationMin: string
  distanceKm: string
  notes: string
}

export interface ParsedSport {
  activity: string
  date: LocalDate
  durationMin: number
  distanceKm: number | null
  notes: string | null
}

export type SportErrors = Partial<Record<keyof SportForm, string>>

export function parseSportForm(
  form: SportForm,
  today: LocalDate,
): { ok: true; value: ParsedSport } | { ok: false; errors: SportErrors } {
  const errors: SportErrors = {}
  const activity = form.activity.trim().replace(/\s+/g, ' ')
  if (activity === '') errors.activity = 'Pick or type an activity.'
  else if (activity.length > 40) errors.activity = 'Keep it under 40 characters.'

  if (!isLocalDate(form.date)) errors.date = 'Pick a date.'
  else if (form.date > today) errors.date = 'That date is in the future.'

  const duration = parseNumber(form.durationMin)
  if (duration === null) errors.durationMin = 'How long did it last?'
  else if (duration === 'invalid' || !Number.isInteger(duration) || duration < 1 || duration > 600) {
    errors.durationMin = 'Enter whole minutes, between 1 and 600.'
  }

  const distance = parseNumber(form.distanceKm)
  if (distance === 'invalid' || (typeof distance === 'number' && (distance <= 0 || distance > 500))) {
    errors.distanceKm = 'Enter a distance in km, up to 500.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      activity,
      date: form.date,
      durationMin: duration as number,
      distanceKm: typeof distance === 'number' ? Math.round(distance * 100) / 100 : null,
      notes: form.notes.trim() === '' ? null : form.notes.trim(),
    },
  }
}
