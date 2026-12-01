import type { Exercise } from '../model/types'
import type { SetDraft } from './workoutEditor'
import { isLogged } from './workoutEditor'

export const MIN_REST_SECONDS = 15
export const MAX_REST_SECONDS = 600
export const REST_STEP_SECONDS = 15

/** Keeps a rest length between 15 s and 10 min, in 5 s steps. */
export function clampRest(seconds: number): number {
  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, Math.round(seconds / 5) * 5))
}

/** Whole seconds left, never negative. Based on the end time, so it stays right after the app sleeps. */
export function secondsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000))
}

/** 102 → "1:42" */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** The rest timer starts when a row goes from not logged to logged. */
export function justLogged(before: SetDraft, after: SetDraft): boolean {
  return !isLogged(before) && isLogged(after)
}

/** Choices on an exercise's rest button. 0 means no timer. */
export const REST_PRESETS = [0, 45, 60, 90, 120, 150, 180, 240, 300] as const

/** An exercise's own rest, or your default when it has none. */
export const restFor = (exercise: Pick<Exercise, 'restSeconds'> | undefined, defaultSeconds: number): number =>
  exercise?.restSeconds ?? defaultSeconds

/** 0 → "Off", 90 → "1:30" */
export const formatRest = (seconds: number): string => (seconds <= 0 ? 'Off' : formatClock(seconds))
