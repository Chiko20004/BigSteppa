import type { Exercise, MuscleGroup } from '../model/types'
import type { BodyRegion, BodyView } from './bodyMap'

/** The muscles shown on the figures, finer than the muscle groups used for sorting. */
export const MUSCLES = [
  'chest',
  'front-delts',
  'side-delts',
  'rear-delts',
  'traps',
  'lats',
  'upper-back',
  'lower-back',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
] as const
export type Muscle = (typeof MUSCLES)[number]

export const MUSCLE_NAME: Record<Muscle, string> = {
  chest: 'chest',
  'front-delts': 'front delts',
  'side-delts': 'side delts',
  'rear-delts': 'rear delts',
  traps: 'traps',
  lats: 'lats',
  'upper-back': 'upper back',
  'lower-back': 'lower back',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  abs: 'abs',
  obliques: 'obliques',
  glutes: 'glutes',
  quads: 'quads',
  hamstrings: 'hamstrings',
  adductors: 'adductors',
  calves: 'calves',
}

/**
 * Where each muscle shows on the figures. The side delts are visible from both
 * sides; front delts only from the front, rear delts only from the back.
 */
export const MUSCLE_REGIONS: Record<Muscle, Record<BodyView, readonly BodyRegion[]>> = {
  chest: { front: ['chest'], back: [] },
  'front-delts': { front: ['deltoids'], back: [] },
  'side-delts': { front: ['deltoids'], back: ['deltoids'] },
  'rear-delts': { front: [], back: ['deltoids'] },
  traps: { front: ['trapezius'], back: ['trapezius'] },
  lats: { front: [], back: ['lats'] },
  'upper-back': { front: [], back: ['upper-back'] },
  'lower-back': { front: [], back: ['lower-back'] },
  biceps: { front: ['biceps'], back: [] },
  triceps: { front: ['triceps'], back: ['triceps'] },
  forearms: { front: ['forearm'], back: ['forearm'] },
  abs: { front: ['abs'], back: [] },
  obliques: { front: ['obliques'], back: [] },
  glutes: { front: [], back: ['gluteal'] },
  quads: { front: ['quadriceps'], back: [] },
  hamstrings: { front: [], back: ['hamstring'] },
  adductors: { front: ['adductors'], back: ['adductors'] },
  calves: { front: ['calves'], back: ['calves'] },
}

/** The side each muscle reads best from, for thumbnails. */
export const MUSCLE_BEST_VIEW: Record<Muscle, BodyView> = {
  chest: 'front',
  'front-delts': 'front',
  'side-delts': 'front',
  'rear-delts': 'back',
  traps: 'back',
  lats: 'back',
  'upper-back': 'back',
  'lower-back': 'back',
  biceps: 'front',
  triceps: 'back',
  forearms: 'front',
  abs: 'front',
  obliques: 'front',
  glutes: 'back',
  quads: 'front',
  hamstrings: 'back',
  adductors: 'front',
  calves: 'back',
}

export interface MuscleTargets {
  /** Main movers, most important first (the first one picks the thumbnail's side). */
  primary: readonly Muscle[]
  /** Helpers. */
  secondary: readonly Muscle[]
}

const t = (primary: Muscle[], secondary: Muscle[] = []): MuscleTargets => ({ primary, secondary })

/** What each built-in exercise works. Keyed by the built-in exercise id. */
export const BUILT_IN_MUSCLES: Readonly<Record<string, MuscleTargets>> = {
  // Chest
  'bench-press': t(['chest'], ['front-delts', 'triceps']),
  'incline-bench-press': t(['chest'], ['front-delts', 'triceps']),
  'decline-bench-press': t(['chest'], ['triceps']),
  'dumbbell-bench-press': t(['chest'], ['front-delts', 'triceps']),
  'incline-dumbbell-press': t(['chest'], ['front-delts', 'triceps']),
  'dumbbell-fly': t(['chest'], ['front-delts']),
  'cable-fly': t(['chest'], ['front-delts']),
  'pec-deck': t(['chest'], ['front-delts']),
  'machine-chest-press': t(['chest'], ['front-delts', 'triceps']),
  'smith-incline-press': t(['chest'], ['front-delts', 'triceps']),
  'push-up': t(['chest'], ['front-delts', 'triceps', 'abs']),
  dips: t(['chest', 'triceps'], ['front-delts']),

  // Back
  deadlift: t(['glutes', 'hamstrings', 'lower-back'], ['quads', 'traps', 'lats', 'forearms']),
  'pull-up': t(['lats'], ['biceps', 'upper-back', 'forearms']),
  'chin-up': t(['lats', 'biceps'], ['upper-back', 'forearms']),
  'lat-pulldown': t(['lats'], ['biceps', 'upper-back']),
  'close-grip-lat-pulldown': t(['lats'], ['biceps', 'upper-back']),
  'barbell-row': t(['lats', 'upper-back'], ['rear-delts', 'traps', 'biceps', 'lower-back']),
  'dumbbell-row': t(['lats', 'upper-back'], ['rear-delts', 'biceps']),
  'seated-cable-row': t(['upper-back', 'lats'], ['rear-delts', 'traps', 'biceps']),
  't-bar-row': t(['upper-back', 'lats'], ['rear-delts', 'traps', 'biceps', 'lower-back']),
  'chest-supported-row': t(['upper-back', 'lats'], ['rear-delts', 'traps', 'biceps']),
  'straight-arm-pulldown': t(['lats'], ['triceps']),
  shrug: t(['traps'], ['forearms']),
  'back-extension': t(['lower-back'], ['glutes', 'hamstrings']),

  // Shoulders
  'overhead-press': t(['front-delts', 'side-delts'], ['triceps', 'traps']),
  'dumbbell-shoulder-press': t(['front-delts', 'side-delts'], ['triceps', 'traps']),
  'arnold-press': t(['front-delts', 'side-delts'], ['triceps']),
  'machine-shoulder-press': t(['front-delts', 'side-delts'], ['triceps']),
  'lateral-raise': t(['side-delts'], ['traps']),
  'cable-lateral-raise': t(['side-delts'], ['traps']),
  'front-raise': t(['front-delts'], ['side-delts']),
  'rear-delt-fly': t(['rear-delts'], ['upper-back', 'traps']),
  'reverse-pec-deck': t(['rear-delts'], ['upper-back', 'traps']),
  'face-pull': t(['rear-delts'], ['upper-back', 'traps']),
  'upright-row': t(['side-delts', 'traps'], ['front-delts', 'biceps']),

  // Biceps
  'barbell-curl': t(['biceps'], ['forearms']),
  'ez-bar-curl': t(['biceps'], ['forearms']),
  'dumbbell-curl': t(['biceps'], ['forearms']),
  'hammer-curl': t(['biceps', 'forearms']),
  'incline-dumbbell-curl': t(['biceps']),
  'preacher-curl': t(['biceps'], ['forearms']),
  'cable-curl': t(['biceps'], ['forearms']),

  // Triceps
  'triceps-pushdown': t(['triceps']),
  'overhead-triceps-extension': t(['triceps']),
  'skull-crusher': t(['triceps']),
  'close-grip-bench-press': t(['triceps', 'chest'], ['front-delts']),
  'dumbbell-kickback': t(['triceps']),

  // Quads
  'back-squat': t(['quads', 'glutes'], ['adductors', 'hamstrings', 'lower-back']),
  'front-squat': t(['quads', 'glutes'], ['adductors', 'abs', 'lower-back']),
  'smith-squat': t(['quads', 'glutes'], ['adductors']),
  'goblet-squat': t(['quads', 'glutes'], ['adductors', 'abs']),
  'leg-press': t(['quads', 'glutes'], ['adductors', 'hamstrings']),
  'hack-squat': t(['quads'], ['glutes', 'adductors']),
  'bulgarian-split-squat': t(['quads', 'glutes'], ['adductors', 'hamstrings']),
  'walking-lunge': t(['quads', 'glutes'], ['adductors', 'hamstrings', 'calves']),
  'leg-extension': t(['quads']),

  // Hamstrings and glutes
  'romanian-deadlift': t(['hamstrings', 'glutes'], ['lower-back', 'forearms']),
  'lying-leg-curl': t(['hamstrings'], ['calves']),
  'seated-leg-curl': t(['hamstrings']),
  'hip-thrust': t(['glutes'], ['hamstrings']),
  'hip-abduction': t(['glutes']),
  'cable-kickback': t(['glutes'], ['hamstrings']),

  // Calves
  'standing-calf-raise': t(['calves']),
  'seated-calf-raise': t(['calves']),

  // Core
  'hanging-leg-raise': t(['abs'], ['obliques', 'forearms']),
  'cable-crunch': t(['abs'], ['obliques']),
  'ab-wheel-rollout': t(['abs'], ['obliques', 'lats']),
  crunch: t(['abs'], ['obliques']),
  'decline-sit-up': t(['abs'], ['obliques']),
}

/** For your own exercises: what their muscle group usually works. */
const GROUP_MUSCLES: Record<MuscleGroup, MuscleTargets> = {
  chest: t(['chest'], ['front-delts', 'triceps']),
  back: t(['lats', 'upper-back'], ['biceps']),
  shoulders: t(['front-delts', 'side-delts', 'rear-delts']),
  biceps: t(['biceps'], ['forearms']),
  triceps: t(['triceps']),
  quads: t(['quads'], ['glutes']),
  hamstrings: t(['hamstrings'], ['glutes']),
  glutes: t(['glutes'], ['hamstrings']),
  calves: t(['calves']),
  core: t(['abs'], ['obliques']),
}

export function musclesFor(exercise: Pick<Exercise, 'id' | 'muscleGroup'>): MuscleTargets {
  return BUILT_IN_MUSCLES[exercise.id] ?? GROUP_MUSCLES[exercise.muscleGroup]
}

/** "Works chest. Also front delts and triceps." */
export function describeMuscles(targets: MuscleTargets): string {
  const list = (ms: readonly Muscle[]) => {
    const names = ms.map((m) => MUSCLE_NAME[m])
    return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  }
  const main = `Works ${list(targets.primary)}.`
  return targets.secondary.length > 0 ? `${main} Also ${list(targets.secondary)}.` : main
}
