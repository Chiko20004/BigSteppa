import { Globe, PenLine, ScanBarcode, Search, Zap } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { candidateFromFood, isBarcode, searchLibrary, type FoodCandidate, type SearchHit } from '../../logic/food'
import { OFF_ERROR_TEXT, fetchProduct, searchProducts, type OffError } from '../../lib/off'
import { formatInt } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'
import { useFoodLibrary } from './useFoodLibrary'

type Online =
  | { state: 'idle' }
  | { state: 'loading'; term: string }
  | { state: 'done'; term: string; hits: SearchHit[] }
  | { state: 'error'; error: OffError }

export interface AddFoodActions {
  onPick: (candidate: FoodCandidate, source: 'manual' | 'barcode') => void
  onBarcode: (barcode: string) => void
  onScan: () => void
  onQuickAdd: () => void
  onNewFood: (name: string) => void
}

/** Search your foods instantly; search Open Food Facts on demand. */
export function AddFoodSheet({ onClose, ...actions }: AddFoodActions & { onClose: () => void }) {
  const { foods, loading } = useFoodLibrary()
  const [search, setSearch] = useState('')
  const [online, setOnline] = useState<Online>({ state: 'idle' })
  const [opening, setOpening] = useState<string | null>(null)
  const [openError, setOpenError] = useState<string | null>(null)

  const term = search.trim()
  const mine = searchLibrary(foods, term)

  async function searchOnline() {
    if (term === '') return
    if (isBarcode(term)) return actions.onBarcode(term)
    setOnline({ state: 'loading', term })
    const r = await searchProducts(term)
    setOnline(r.ok ? { state: 'done', term, hits: r.hits } : { state: 'error', error: r.error })
  }

  async function openHit(hit: SearchHit) {
    setOpening(hit.barcode)
    setOpenError(null)
    const r = await fetchProduct(hit.barcode)
    setOpening(null)
    if (!r.ok) return setOpenError(OFF_ERROR_TEXT[r.error])
    if (r.product.kind === 'found') return actions.onPick(r.product.candidate, 'manual')
    // Found in search but missing nutrition: same path as a scanned product.
    actions.onBarcode(hit.barcode)
  }

  return (
    <Sheet title="Add food" onClose={onClose}>
      <form
        className="sticky top-0 z-10 bg-iron pt-1 pb-3"
        onSubmit={(e) => {
          e.preventDefault()
          void searchOnline()
        }}
      >
        <div className="flex items-center gap-2 rounded-lg bg-iron-2 px-3">
          <Search size={18} className="text-muted" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setOnline({ state: 'idle' })
            }}
            placeholder="Search foods or type a barcode"
            aria-label="Search foods"
            className="min-w-0 flex-1 bg-transparent py-3 text-[17px] outline-none placeholder:text-muted/60"
          />
        </div>
      </form>

      <div className="grid grid-cols-3 gap-2">
        <Action icon={<ScanBarcode size={22} />} label="Scan" onClick={actions.onScan} />
        <Action icon={<Zap size={22} />} label="Quick add" onClick={actions.onQuickAdd} />
        <Action icon={<PenLine size={22} />} label="New food" onClick={() => actions.onNewFood(term)} />
      </div>

      <section className="mt-6">
        <h3 className="mb-1.5 text-[15px] text-muted">{term ? 'Your foods' : 'Recent'}</h3>
        {loading ? null : mine.length === 0 ? (
          <p className="text-[15px] text-muted">
            {term ? `Nothing saved matches “${term}”.` : 'Foods you log are saved here for one-tap logging.'}
          </p>
        ) : (
          <ul className="overflow-hidden rounded-lg bg-iron-2">
            {mine.map((f, i) => (
              <li key={f.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                <button
                  type="button"
                  onClick={() => actions.onPick(candidateFromFood(f), 'manual')}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate">{f.name}</span>
                    {f.brand && <span className="block truncate text-[14px] text-muted">{f.brand}</span>}
                  </span>
                  <span className="shrink-0 text-[14px] text-muted">{formatInt(f.per100g.kcal)} kcal/100 g</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {term !== '' && (
        <section className="mt-6">
          <h3 className="mb-1.5 text-[15px] text-muted">Open Food Facts</h3>
          {online.state === 'idle' && (
            <button
              type="button"
              onClick={() => void searchOnline()}
              className="flex w-full items-center gap-3 rounded-lg border border-dashed border-iron-3 px-4 py-3 text-left"
            >
              <Globe size={20} className="text-plate-blue" aria-hidden="true" />
              {isBarcode(term) ? `Look up barcode ${term}` : `Search for “${term}”`}
            </button>
          )}
          {online.state === 'loading' && <p className="text-[15px] text-muted">Searching…</p>}
          {online.state === 'error' && <p className="text-[15px] text-plate-yellow">{OFF_ERROR_TEXT[online.error]}</p>}
          {online.state === 'done' &&
            (online.hits.length === 0 ? (
              <p className="text-[15px] text-muted">
                No products found for “{online.term}”. Try other words, scan it, or add it as a new food.
              </p>
            ) : (
              <ul className="overflow-hidden rounded-lg bg-iron-2">
                {online.hits.map((h, i) => (
                  <li key={h.barcode} className={i > 0 ? 'border-t border-iron-3' : ''}>
                    <button
                      type="button"
                      disabled={opening !== null}
                      onClick={() => void openHit(h)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left disabled:opacity-60"
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{h.name}</span>
                        {h.brand && <span className="block truncate text-[14px] text-muted">{h.brand}</span>}
                      </span>
                      {opening === h.barcode && <span className="shrink-0 text-[14px] text-muted">Opening…</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          {openError && <p className="mt-2 text-[15px] text-plate-yellow">{openError}</p>}
        </section>
      )}
    </Sheet>
  )
}

function Action({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-xl bg-iron-2 py-3 text-[14px] font-medium active:bg-iron-3"
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </button>
  )
}
