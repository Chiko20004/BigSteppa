import { useState } from 'react'
import { parseNewFood, type FoodCandidate, type NewFoodForm } from '../../logic/food'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

/**
 * A food from its label. Used for things Open Food Facts doesn't have, or has
 * without nutrition. Values are per 100 g, as printed on French labels.
 */
export function NewFoodSheet({
  initial,
  barcode,
  note,
  onNext,
  onBack,
}: {
  initial?: Partial<NewFoodForm>
  barcode: string | null
  note?: string
  onNext: (candidate: FoodCandidate) => void
  onBack: () => void
}) {
  const [form, setForm] = useState<NewFoodForm>({
    name: '',
    brand: '',
    kcal: '',
    protein: '',
    carbs: '',
    fat: '',
    servingG: '',
    ...initial,
  })
  const [errors, setErrors] = useState<Partial<Record<keyof NewFoodForm, string>>>({})
  const set = (key: keyof NewFoodForm) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function next() {
    const r = parseNewFood(form)
    if (!r.ok) return setErrors(r.errors)
    onNext({ ...r.value, barcode, libraryId: null })
  }

  const text = 'w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] outline-none placeholder:text-muted/60'

  return (
    <Sheet title="New food" onClose={onBack} footer={<PrimaryButton onClick={next}>Save and choose amount</PrimaryButton>}>
      {note && <p className="mb-4 rounded-2xl bg-iron-2 px-4 py-3 text-[15px] text-muted">{note}</p>}
      <div className="flex flex-col gap-5 pt-1">
        <Field label="Name" error={errors.name}>
          <input type="text" value={form.name} onChange={(e) => set('name')(e.target.value)} className={text} />
        </Field>
        <Field label="Brand (optional)">
          <input type="text" value={form.brand} onChange={(e) => set('brand')(e.target.value)} className={text} />
        </Field>
        <p className="-mb-2 text-[15px] font-semibold">Per 100 g, from the label</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories" error={errors.kcal}>
            <NumberInput value={form.kcal} onChange={set('kcal')} suffix="kcal" decimals invalid={!!errors.kcal} />
          </Field>
          <Field label="Protein" error={errors.protein}>
            <NumberInput value={form.protein} onChange={set('protein')} suffix="g" decimals invalid={!!errors.protein} />
          </Field>
          <Field label="Carbs (optional)" error={errors.carbs}>
            <NumberInput value={form.carbs} onChange={set('carbs')} suffix="g" decimals invalid={!!errors.carbs} />
          </Field>
          <Field label="Fat (optional)" error={errors.fat}>
            <NumberInput value={form.fat} onChange={set('fat')} suffix="g" decimals invalid={!!errors.fat} />
          </Field>
        </div>
        <Field label="Serving size (optional)" hint="Adds a one-tap “1 serving” amount." error={errors.servingG}>
          <NumberInput value={form.servingG} onChange={set('servingG')} suffix="g" decimals invalid={!!errors.servingG} />
        </Field>
      </div>
    </Sheet>
  )
}
