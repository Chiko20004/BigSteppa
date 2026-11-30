import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { parseGrams } from '../../logic/food'
import { macrosForGrams } from '../../logic/nutrition'
import { logFood, removeFood } from '../../lib/foodLog'
import type { FoodLogEntry, LocalDate } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { formatInt, formatKg } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'
import { useFoodLibrary } from './useFoodLibrary'

/** Change the amount of something you logged, or remove it. */
export function EntrySheet({ entry, date, onClose }: { entry: FoodLogEntry; date: LocalDate; onClose: () => void }) {
  const { uid } = useAppData()
  const { foods } = useFoodLibrary()
  const food = entry.foodId ? foods.find((f) => f.id === entry.foodId) : undefined
  const canChangeAmount = entry.grams !== null && food !== undefined
  const [grams, setGrams] = useState(entry.grams === null ? '' : String(entry.grams))
  const [confirmDelete, setConfirmDelete] = useState(false)

  const parsed = parseGrams(grams)
  const macros = canChangeAmount && parsed !== null ? macrosForGrams(food.per100g, parsed) : entry
  const changed = canChangeAmount && parsed !== null && parsed !== entry.grams

  function save() {
    if (changed && food && parsed !== null) logFood(uid, date, { ...entry, grams: parsed, ...macrosForGrams(food.per100g, parsed) })
    onClose()
  }

  return (
    <Sheet title="Logged food" onClose={onClose} footer={<PrimaryButton onClick={save}>{changed ? 'Save amount' : 'Done'}</PrimaryButton>}>
      <p className="pt-1 text-[20px] font-semibold">{entry.name}</p>
      <p className="mt-1 text-[15px] text-muted">
        {formatInt(macros.kcal)} kcal, {formatKg(macros.proteinG)} g protein
        {entry.grams !== null && !canChangeAmount ? `, ${formatKg(entry.grams)} g` : ''}
      </p>

      {canChangeAmount && (
        <div className="mt-6">
          <Field label="Amount" error={parsed === null ? 'Enter grams, up to 5,000.' : undefined}>
            <NumberInput value={grams} onChange={setGrams} suffix="g" decimals invalid={parsed === null} />
          </Field>
        </div>
      )}

      <div className="mt-10 flex justify-center">
        <button
          type="button"
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true)
            removeFood(uid, date, entry.id)
            onClose()
          }}
          onBlur={() => setConfirmDelete(false)}
          className={`rounded-full px-5 py-2.5 text-[15px] ${
            confirmDelete ? 'bg-plate-red font-semibold' : 'text-muted underline underline-offset-4'
          }`}
        >
          {confirmDelete ? 'Tap again to remove' : 'Remove from this day'}
        </button>
      </div>
    </Sheet>
  )
}
