import { useCallback, useEffect, useState } from 'react'
import { candidateFromFood, type FoodCandidate } from '../../logic/food'
import type { NewFoodForm } from '../../logic/food'
import { OFF_ERROR_TEXT, fetchProduct } from '../../lib/off'
import type { LocalDate } from '../../model/types'
import { PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'
import { AddFoodSheet } from './AddFoodSheet'
import { NewFoodSheet } from './NewFoodSheet'
import { PortionSheet } from './PortionSheet'
import { QuickAddSheet } from './QuickAddSheet'
import { ScanSheet } from './ScanSheet'
import { useFoodLibrary } from './useFoodLibrary'

type Step =
  | { kind: 'add' }
  | { kind: 'scan' }
  | { kind: 'lookup'; barcode: string }
  | { kind: 'portion'; candidate: FoodCandidate; source: 'manual' | 'barcode' }
  | { kind: 'quick' }
  | { kind: 'new'; initial?: Partial<NewFoodForm>; barcode: string | null; note?: string }

/**
 * Everything between "Add food" and the entry landing in your day: one screen
 * at a time, with ✕ going back a step.
 */
export function FoodFlow({ date, start, onClose }: { date: LocalDate; start: 'add' | 'scan'; onClose: () => void }) {
  const [stack, setStack] = useState<Step[]>([{ kind: start }])
  const step = stack.at(-1)
  const push = (s: Step) => setStack((st) => [...st, s])
  const back = () => (stack.length > 1 ? setStack((st) => st.slice(0, -1)) : onClose())
  // Replaces the scan screen so ✕ from the result goes back to search, not the camera.
  const onDetected = useCallback(
    (barcode: string) => setStack((st) => [...st.slice(0, -1), { kind: 'lookup', barcode }]),
    [],
  )

  if (!step) return null
  switch (step.kind) {
    case 'add':
      return (
        <AddFoodSheet
          onClose={back}
          onPick={(candidate, source) => push({ kind: 'portion', candidate, source })}
          onBarcode={(barcode) => push({ kind: 'lookup', barcode })}
          onScan={() => push({ kind: 'scan' })}
          onQuickAdd={() => push({ kind: 'quick' })}
          onNewFood={(name) => push({ kind: 'new', initial: { name }, barcode: null })}
        />
      )
    case 'scan':
      return <ScanSheet onDetected={onDetected} onBack={back} />
    case 'lookup':
      return (
        <LookupSheet
          key={step.barcode}
          barcode={step.barcode}
          onBack={back}
          onResolved={(next) => setStack((st) => [...st.slice(0, -1), next])}
        />
      )
    case 'portion':
      return <PortionSheet candidate={step.candidate} source={step.source} date={date} onLogged={onClose} onBack={back} />
    case 'quick':
      return <QuickAddSheet date={date} onLogged={onClose} onBack={back} />
    case 'new':
      return (
        <NewFoodSheet
          initial={step.initial}
          barcode={step.barcode}
          note={step.note}
          onBack={back}
          onNext={(candidate) => push({ kind: 'portion', candidate, source: step.barcode ? 'barcode' : 'manual' })}
        />
      )
  }
}

/** A barcode: your library first (works offline), then Open Food Facts. */
function LookupSheet({
  barcode,
  onBack,
  onResolved,
}: {
  barcode: string
  onBack: () => void
  onResolved: (next: Step) => void
}) {
  const { foods, loading } = useFoodLibrary()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (loading) return
    const saved = foods.find((f) => f.barcode === barcode)
    if (saved) return onResolved({ kind: 'portion', candidate: candidateFromFood(saved), source: 'barcode' })

    let cancelled = false
    void fetchProduct(barcode).then((r) => {
      if (cancelled) return
      if (!r.ok) return setError(OFF_ERROR_TEXT[r.error])
      const p = r.product
      if (p.kind === 'found') return onResolved({ kind: 'portion', candidate: p.candidate, source: 'barcode' })
      onResolved({
        kind: 'new',
        barcode,
        initial: p.kind === 'incomplete' ? { name: p.name, brand: p.brand ?? '' } : undefined,
        note:
          p.kind === 'incomplete'
            ? 'Open Food Facts knows this product but not its nutrition. Copy it from the label once and it’s saved for next time.'
            : 'This barcode isn’t on Open Food Facts yet. Add it once and scanning it next time is instant.',
      })
    })
    return () => {
      cancelled = true
    }
    // Runs once per attempt; `foods` is only read when the library first loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barcode, loading, attempt])

  return (
    <Sheet
      title="Barcode"
      onClose={onBack}
      footer={
        error ? (
          <PrimaryButton
            onClick={() => {
              setError(null)
              setAttempt((a) => a + 1)
            }}
          >
            Try again
          </PrimaryButton>
        ) : undefined
      }
    >
      <p className="numeral pt-2 text-[28px]">{barcode}</p>
      <p className={`mt-3 text-[15px] ${error ? 'text-plate-yellow' : 'text-muted'}`}>{error ?? 'Looking it up…'}</p>
      {error && (
        <button
          type="button"
          onClick={() => onResolved({ kind: 'new', barcode })}
          className="mt-6 text-[15px] font-medium underline underline-offset-4"
        >
          Add it from the label instead
        </button>
      )}
    </Sheet>
  )
}
