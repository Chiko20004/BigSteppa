import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { loggedAtFor, parseQuickAdd, type QuickAddForm } from '../../logic/food'
import { logFood } from '../../lib/foodLog'
import { newEntryId } from '../../lib/foods'
import type { LocalDate } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

/** Just the numbers: for a restaurant meal or anything you only have totals for. */
export function QuickAddSheet({ date, onLogged, onBack }: { date: LocalDate; onLogged: () => void; onBack: () => void }) {
  const { uid } = useAppData()
  const [form, setForm] = useState<QuickAddForm>({ name: '', kcal: '', protein: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof QuickAddForm, string>>>({})
  const set = (key: keyof QuickAddForm) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function log() {
    const r = parseQuickAdd(form)
    if (!r.ok) return setErrors(r.errors)
    logFood(uid, date, {
      id: newEntryId(uid),
      foodId: null,
      name: r.value.name,
      grams: null,
      loggedAt: loggedAtFor(date, new Date()),
      source: 'manual',
      kcal: r.value.kcal,
      proteinG: r.value.proteinG,
      carbsG: null,
      fatG: null,
    })
    onLogged()
  }

  return (
    <Sheet title="Quick add" onClose={onBack} footer={<PrimaryButton onClick={log}>Log it</PrimaryButton>}>
      <div className="flex flex-col gap-5 pt-1">
        <Field label="What was it? (optional)">
          <input
            type="text"
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            placeholder="Kebab, restaurant lunch…"
            className="w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] outline-none placeholder:text-muted/60"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories" error={errors.kcal}>
            <NumberInput value={form.kcal} onChange={set('kcal')} suffix="kcal" invalid={!!errors.kcal} />
          </Field>
          <Field label="Protein" error={errors.protein}>
            <NumberInput value={form.protein} onChange={set('protein')} suffix="g" decimals invalid={!!errors.protein} />
          </Field>
        </div>
      </div>
    </Sheet>
  )
}
