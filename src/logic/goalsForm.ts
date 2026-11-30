import type { ActivityLevel, BodyProfile, GoalDirection, Sex, UserSettings, WeighIn } from '../model/types'

/** Everything in the form is kept as typed text until it's saved. */
export interface GoalsForm {
  sex: Sex | ''
  birthYear: string
  heightCm: string
  weightKg: string
  activity: ActivityLevel | ''
  direction: GoalDirection | ''
  manualCalories: string
  manualProtein: string
}

export type GoalsFormErrors = Partial<Record<keyof GoalsForm | 'body', string>>

export interface ParsedGoalsForm {
  body: BodyProfile | null
  weightKg: number | null
  manualCalorieGoal: number | null
  manualProteinGoalG: number | null
}

export function goalsFormFrom(settings: UserSettings, latestWeighIn: WeighIn | null): GoalsForm {
  const body = settings.body
  return {
    sex: body?.sex ?? '',
    birthYear: body ? String(body.birthYear) : '',
    heightCm: body ? String(body.heightCm) : '',
    weightKg: latestWeighIn ? String(latestWeighIn.kg) : '',
    activity: body?.activity ?? '',
    direction: body?.direction ?? '',
    manualCalories: settings.manualCalorieGoal === null ? '' : String(settings.manualCalorieGoal),
    manualProtein: settings.manualProteinGoalG === null ? '' : String(settings.manualProteinGoalG),
  }
}

/** Accepts "82.5" and "82,5" (French keyboards type a comma). Empty → null. */
export function parseNumber(text: string): number | null | 'invalid' {
  const cleaned = text.trim().replace(',', '.')
  if (cleaned === '') return null
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return 'invalid'
  return Number(cleaned)
}

function inRange(
  text: string,
  min: number,
  max: number,
  message: string,
  wholeOnly: boolean,
): { value: number | null; error?: string } {
  const n = parseNumber(text)
  if (n === null) return { value: null }
  if (n === 'invalid' || n < min || n > max || (wholeOnly && !Number.isInteger(n))) {
    return { value: null, error: message }
  }
  return { value: wholeOnly ? n : Math.round(n * 10) / 10 }
}

export function parseGoalsForm(
  form: GoalsForm,
  year: number,
): { ok: true; value: ParsedGoalsForm } | { ok: false; errors: GoalsFormErrors } {
  const errors: GoalsFormErrors = {}

  const birthYear = inRange(form.birthYear, 1920, year - 12, `Enter a year between 1920 and ${year - 12}.`, true)
  const height = inRange(form.heightCm, 120, 230, 'Enter your height in cm, between 120 and 230.', false)
  const weight = inRange(form.weightKg, 30, 300, 'Enter your weight in kg, between 30 and 300.', false)
  const calories = inRange(form.manualCalories, 800, 6000, 'Enter a whole number between 800 and 6,000.', true)
  const protein = inRange(form.manualProtein, 20, 400, 'Enter a whole number of grams between 20 and 400.', true)

  if (birthYear.error) errors.birthYear = birthYear.error
  if (height.error) errors.heightCm = height.error
  if (weight.error) errors.weightKg = weight.error
  if (calories.error) errors.manualCalories = calories.error
  if (protein.error) errors.manualProtein = protein.error

  const bodyParts = [form.sex, form.birthYear.trim(), form.heightCm.trim(), form.activity, form.direction]
  const filled = bodyParts.filter((p) => p !== '').length
  let body: BodyProfile | null = null
  if (filled === bodyParts.length) {
    if (form.sex && birthYear.value !== null && height.value !== null && form.activity && form.direction) {
      body = {
        sex: form.sex,
        birthYear: birthYear.value,
        heightCm: height.value,
        activity: form.activity,
        direction: form.direction,
      }
    }
  } else if (filled > 0) {
    errors.body = 'Fill in every field above to use the calculator, or clear them all.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    value: {
      body,
      weightKg: weight.value,
      manualCalorieGoal: calories.value,
      manualProteinGoalG: protein.value,
    },
  }
}
