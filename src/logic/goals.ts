import type { ActivityLevel, BodyProfile, GoalDirection, UserSettings } from '../model/types'

export const ACTIVITY_LEVELS: readonly { id: ActivityLevel; label: string; factor: number }[] = [
  { id: 'sedentary', label: 'Desk job, little exercise', factor: 1.2 },
  { id: 'light', label: 'Training 1–3 times a week', factor: 1.375 },
  { id: 'moderate', label: 'Training 3–5 times a week', factor: 1.55 },
  { id: 'active', label: 'Training 6–7 times a week', factor: 1.725 },
  { id: 'very_active', label: 'Physical job and training', factor: 1.9 },
]

export const GOAL_DIRECTIONS: readonly { id: GoalDirection; label: string; kcalPerDay: number }[] = [
  { id: 'lose', label: 'Lose fat', kcalPerDay: -500 },
  { id: 'maintain', label: 'Maintain', kcalPerDay: 0 },
  { id: 'gain', label: 'Build muscle', kcalPerDay: 250 },
]

/** Grams of protein per kg of body weight (lifters' range is 1.6 to 2.2). */
export const PROTEIN_G_PER_KG = 1.8

export interface GoalSuggestion {
  /** Resting burn (Mifflin-St Jeor). */
  bmr: number
  /** Daily burn including activity. */
  maintenance: number
  calories: number
  proteinG: number
}

const roundTo = (n: number, step: number): number => Math.round(n / step) * step

/**
 * Starting-point goals from the standard formula. Never suggests eating
 * below your resting burn, however aggressive the goal.
 */
export function suggestGoals(body: BodyProfile, weightKg: number, year: number): GoalSuggestion {
  const age = year - body.birthYear
  const bmr = 10 * weightKg + 6.25 * body.heightCm - 5 * age + (body.sex === 'male' ? 5 : -161)
  const factor = ACTIVITY_LEVELS.find((a) => a.id === body.activity)?.factor ?? 1.2
  const maintenance = bmr * factor
  const adjust = GOAL_DIRECTIONS.find((g) => g.id === body.direction)?.kcalPerDay ?? 0
  return {
    bmr: Math.round(bmr),
    maintenance: roundTo(maintenance, 10),
    calories: roundTo(Math.max(maintenance + adjust, bmr), 10),
    proteinG: roundTo(weightKg * PROTEIN_G_PER_KG, 5),
  }
}

export interface Goal {
  value: number
  source: 'manual' | 'calculated'
}

export interface Goals {
  calories: Goal | null
  proteinG: Goal | null
  suggestion: GoalSuggestion | null
}

/** The goals the app uses: your own numbers first, then the calculator's. */
export function resolveGoals(
  settings: UserSettings,
  latestWeightKg: number | null,
  year: number,
): Goals {
  const suggestion =
    settings.body && latestWeightKg !== null ? suggestGoals(settings.body, latestWeightKg, year) : null
  const pick = (manual: number | null, calculated: number | undefined): Goal | null =>
    manual !== null
      ? { value: manual, source: 'manual' }
      : calculated !== undefined
        ? { value: calculated, source: 'calculated' }
        : null
  return {
    calories: pick(settings.manualCalorieGoal, suggestion?.calories),
    proteinG: pick(settings.manualProteinGoalG, suggestion?.proteinG),
    suggestion,
  }
}
