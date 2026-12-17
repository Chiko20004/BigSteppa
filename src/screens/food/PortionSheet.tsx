import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { defaultGrams, entryFromCandidate, loggedAtFor, parseGrams, portionOptions, type FoodCandidate } from '../../logic/food'
import { macrosForGrams } from '../../logic/nutrition'
import { logFood } from '../../lib/foodLog'
import { newEntryId, saveToLibrary } from '../../lib/foods'
import type { FoodLogSource, LocalDate } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { formatInt, formatKg } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'

/** How much did you have? Shows the macros for the amount, then logs it. */
export function PortionSheet({
  candidate,
  source,
  date,
  onLogged,
  onBack,
}: {
  candidate: FoodCandidate
  source: Exclude<FoodLogSource, 'photo'>
  date: LocalDate
  onLogged: () => void
  onBack: () => void
}) {
  const { uid } = useAppData()
  const [grams, setGrams] = useState(String(defaultGrams(candidate)))
  const [error, setError] = useState<string | null>(null)
  const parsed = parseGrams(grams)
  const macros = parsed === null ? null : macrosForGrams(candidate.per100g, parsed)

  function log() {
    if (parsed === null) {
      setError('Enter an amount in grams, up to 5,000.')
      return
    }
    const foodId = saveToLibrary(uid, candidate)
    logFood(
      uid,
      date,
      entryFromCandidate(candidate, parsed, {
        id: newEntryId(uid),
        foodId,
        loggedAt: loggedAtFor(date, new Date()),
        source,
      }),
    )
    onLogged()
  }

  return (
    <Sheet
      title="How much?"
      onClose={onBack}
      footer={
        <PrimaryButton onClick={log}>
          {macros ? `Log ${formatInt(macros.kcal)} kcal, ${formatKg(macros.proteinG)} g protein` : 'Log it'}
        </PrimaryButton>
      }
    >
      <p className="pt-1 text-[20px] font-semibold">{candidate.name}</p>
      <p className="text-[15px] text-muted">
        {candidate.brand ? `${candidate.brand}. ` : ''}
        Per 100 g: {formatInt(candidate.per100g.kcal)} kcal, {formatKg(candidate.per100g.proteinG)} g protein
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <Field label="Amount" error={error ?? undefined}>
          <NumberInput
            value={grams}
            onChange={(v) => {
              setGrams(v)
              setError(null)
            }}
            suffix="g"
            decimals
            invalid={!!error}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          {portionOptions(candidate).map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={parsed === o.grams}
              onClick={() => setGrams(String(o.grams))}
              className={`rounded-full px-3.5 py-2 text-[15px] ${
                parsed === o.grams ? 'bg-chalk font-semibold text-iron' : 'bg-iron-2'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {macros && (
        <div className="mt-8 grid grid-cols-2 gap-3" aria-live="polite">
          <div className="rounded-3xl bg-iron-2 px-4 py-3">
            <p className="numeral text-[32px] text-plate-red">{formatInt(macros.kcal)}</p>
            <p className="mt-1 text-[14px] text-muted">kcal</p>
          </div>
          <div className="rounded-3xl bg-iron-2 px-4 py-3">
            <p className="numeral text-[32px] text-plate-blue">{formatKg(macros.proteinG)}</p>
            <p className="mt-1 text-[14px] text-muted">g protein</p>
          </div>
        </div>
      )}
    </Sheet>
  )
}
