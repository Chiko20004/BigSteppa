import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { ACTIVITY_LEVELS, GOAL_DIRECTIONS, suggestGoals } from '../../logic/goals'
import { relativeDay } from '../../logic/home'
import { goalsFormFrom, parseGoalsForm, type GoalsForm, type GoalsFormErrors } from '../../logic/goalsForm'
import { updateSettings } from '../../lib/settings'
import { logWeighIn } from '../../lib/weighIns'
import { ChoiceList, Field, NumberInput, PrimaryButton, Segmented } from '../../ui/fields'
import { formatInt } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'

const SEXES = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
] as const

export function GoalsSheet({ onClose }: { onClose: () => void }) {
  const { uid, today, settings, latestWeighIn } = useAppData()
  const year = Number(today.slice(0, 4))
  const [form, setForm] = useState<GoalsForm>(() => goalsFormFrom(settings, latestWeighIn))
  const [errors, setErrors] = useState<GoalsFormErrors>({})

  const set = <K extends keyof GoalsForm>(key: K) => (value: GoalsForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined, body: undefined }))
  }

  // Live suggestion as you type, once the profile and weight are complete and valid.
  const parsed = parseGoalsForm(form, year)
  const suggestion =
    parsed.ok && parsed.value.body && parsed.value.weightKg !== null
      ? suggestGoals(parsed.value.body, parsed.value.weightKg, year)
      : null

  function save() {
    const result = parseGoalsForm(form, year)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    const { body, weightKg, manualCalorieGoal, manualProteinGoalG } = result.value
    updateSettings(uid, { body, manualCalorieGoal, manualProteinGoalG })
    if (weightKg !== null && weightKg !== latestWeighIn?.kg) logWeighIn(uid, today, weightKg)
    onClose()
  }

  return (
    <Sheet title="Goals" onClose={onClose} footer={<PrimaryButton onClick={save}>Save goals</PrimaryButton>}>
      <section className="flex flex-col gap-5 pt-2">
        <p className="text-[15px] text-muted">
          Fill these in and the calculator suggests your daily calories and protein.
        </p>
        <Segmented label="Sex" options={SEXES} value={form.sex} onChange={set('sex')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Birth year" error={errors.birthYear}>
            <NumberInput value={form.birthYear} onChange={set('birthYear')} placeholder="2004" invalid={!!errors.birthYear} />
          </Field>
          <Field label="Height" error={errors.heightCm}>
            <NumberInput value={form.heightCm} onChange={set('heightCm')} suffix="cm" invalid={!!errors.heightCm} />
          </Field>
        </div>
        <Field
          label="Weight today"
          hint={
            latestWeighIn
              ? `Last weigh-in ${relativeDay(latestWeighIn.date, today)}. A new number logs today's weight.`
              : 'This becomes your first weigh-in.'
          }
          error={errors.weightKg}
        >
          <NumberInput value={form.weightKg} onChange={set('weightKg')} suffix="kg" decimals invalid={!!errors.weightKg} />
        </Field>
        <ChoiceList label="Activity" options={ACTIVITY_LEVELS} value={form.activity} onChange={set('activity')} />
        <Segmented label="Goal" options={GOAL_DIRECTIONS} value={form.direction} onChange={set('direction')} />
        {errors.body && <p className="text-[14px] text-plate-yellow">{errors.body}</p>}
      </section>

      <section className="mt-8 rounded-3xl bg-iron-2 px-4 py-4" aria-live="polite">
        {suggestion ? (
          <>
            <p className="text-[15px] text-muted">Suggested per day</p>
            <p className="mt-2 flex items-baseline gap-5">
              <span>
                <span className="numeral text-[32px] text-plate-red">{formatInt(suggestion.calories)}</span>{' '}
                <span className="text-muted">kcal</span>
              </span>
              <span>
                <span className="numeral text-[32px] text-plate-blue">{suggestion.proteinG}</span>{' '}
                <span className="text-muted">g protein</span>
              </span>
            </p>
            <p className="mt-2 text-[14px] text-muted">
              Maintenance is about {formatInt(suggestion.maintenance)} kcal. Treat this as a starting point and
              adjust after two or three weeks of weigh-ins.
            </p>
          </>
        ) : (
          <p className="text-[15px] text-muted">Your suggestion appears here once the fields above are filled in.</p>
        )}
      </section>

      <section className="mt-8 flex flex-col gap-4">
        <div>
          <h3 className="text-[17px] font-semibold">Your own numbers</h3>
          <p className="mt-1 text-[15px] text-muted">
            Optional. A number here replaces the suggestion. Leave it empty to follow the calculator.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories" error={errors.manualCalories}>
            <NumberInput
              value={form.manualCalories}
              onChange={set('manualCalories')}
              suffix="kcal"
              placeholder={suggestion ? String(suggestion.calories) : undefined}
              invalid={!!errors.manualCalories}
            />
          </Field>
          <Field label="Protein" error={errors.manualProtein}>
            <NumberInput
              value={form.manualProtein}
              onChange={set('manualProtein')}
              suffix="g"
              placeholder={suggestion ? String(suggestion.proteinG) : undefined}
              invalid={!!errors.manualProtein}
            />
          </Field>
        </div>
      </section>
    </Sheet>
  )
}
