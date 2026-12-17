import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { parseNumber } from '../../logic/goalsForm'
import { deleteWeighIn, logWeighIn } from '../../lib/weighIns'
import type { LocalDate, WeighIn } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

/** Log (or correct) one day's weight. One weigh-in per day. */
export function WeighInSheet({
  existing,
  initialDate,
  onClose,
}: {
  /** Weigh-ins already loaded, to pre-fill a day that has one. */
  existing: readonly WeighIn[]
  initialDate?: LocalDate
  onClose: () => void
}) {
  const { uid, today, latestWeighIn } = useAppData()
  const [date, setDate] = useState(initialDate ?? today)
  const onDay = existing.find((w) => w.date === date)
  const [kg, setKg] = useState(() => String(onDay?.kg ?? latestWeighIn?.kg ?? ''))
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function save() {
    const n = parseNumber(kg)
    if (typeof n !== 'number' || n < 30 || n > 300) return setError('Enter your weight in kg, between 30 and 300.')
    logWeighIn(uid, date, Math.round(n * 10) / 10)
    onClose()
  }

  return (
    <Sheet title="Log weight" onClose={onClose} footer={<PrimaryButton onClick={save}>Save weight</PrimaryButton>}>
      <p className="pt-1 text-[15px] text-muted">
        Weigh yourself in the morning, after the toilet and before eating, so days compare fairly.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Field label="Weight" error={error ?? undefined}>
          <NumberInput
            value={kg}
            onChange={(v) => {
              setKg(v)
              setError(null)
            }}
            suffix="kg"
            decimals
            invalid={!!error}
          />
        </Field>
        <Field label="Day">
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              if (!e.target.value) return
              setDate(e.target.value)
              const other = existing.find((w) => w.date === e.target.value)
              if (other) setKg(String(other.kg))
            }}
            className="w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] [color-scheme:dark]"
          />
        </Field>
      </div>
      {onDay && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) return setConfirmDelete(true)
              deleteWeighIn(uid, date)
              onClose()
            }}
            onBlur={() => setConfirmDelete(false)}
            className={`rounded-full px-5 py-2.5 text-[15px] ${
              confirmDelete ? 'bg-plate-red font-semibold' : 'text-muted underline underline-offset-4'
            }`}
          >
            {confirmDelete ? 'Tap again to remove' : 'Remove this weigh-in'}
          </button>
        </div>
      )}
    </Sheet>
  )
}
