import type { Food, FoodLogEntry, FoodLogSource, LocalDate, Macros } from '../model/types'
import { toLocalDate } from './dates'
import { parseNumber } from './goalsForm'
import { macrosForGrams } from './nutrition'

/** Something you can log: a food from your library, or a product found online. */
export interface FoodCandidate {
  name: string
  brand: string | null
  barcode: string | null
  per100g: Macros
  servingG: number | null
  /** Set when it's already in your library. */
  libraryId: string | null
}

export const candidateFromFood = (food: Food): FoodCandidate => ({
  name: food.name,
  brand: food.brand,
  barcode: food.barcode,
  per100g: food.per100g,
  servingG: food.servingG,
  libraryId: food.id,
})

/** Products found by barcode get a fixed library id, so scanning twice never duplicates them. */
export const barcodeFoodId = (barcode: string): string => `off-${barcode}`

export const isBarcode = (text: string): boolean => /^\d{8,14}$/.test(text)

// ─── Open Food Facts ─────────────────────────────────────────────────────────

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Product names come as a string, or keyed by language in some responses. */
function text(v: unknown): string | null {
  if (typeof v === 'string') return v.trim() || null
  if (v && typeof v === 'object') {
    const byLang = v as Record<string, unknown>
    for (const key of ['fr', 'en', 'main']) {
      const t = text(byLang[key])
      if (t) return t
    }
    for (const value of Object.values(byLang)) {
      const t = text(value)
      if (t) return t
    }
  }
  return null
}

function firstBrand(v: unknown): string | null {
  if (Array.isArray(v)) return text(v[0])
  const s = text(v)
  return s ? (s.split(',')[0]?.trim() ?? null) : null
}

const round1 = (n: number): number => Math.round(n * 10) / 10

export type ParsedProduct =
  | { kind: 'found'; candidate: FoodCandidate }
  /** On Open Food Facts, but without calories or protein: you fill them in from the label. */
  | { kind: 'incomplete'; name: string; brand: string | null; barcode: string }
  | { kind: 'not_found' }

/** Reads a /api/v2/product response. */
export function parseOffProduct(json: unknown, barcode: string): ParsedProduct {
  const body = (json ?? {}) as { status?: number; product?: Record<string, unknown> }
  const p = body.product
  if (!p || body.status === 0) return { kind: 'not_found' }

  const name =
    text(p.product_name) ?? text(p.product_name_fr) ?? text(p.product_name_en) ?? text(p.generic_name) ?? 'Unnamed product'
  const brand = firstBrand(p.brands)
  const n = (p.nutriments ?? {}) as Record<string, unknown>
  const kJ = num(n['energy_100g'])
  const kcal = num(n['energy-kcal_100g']) ?? (kJ !== null ? kJ / 4.184 : null)
  const protein = num(n['proteins_100g'])
  if (kcal === null || protein === null) return { kind: 'incomplete', name, brand, barcode }

  const serving = num(p.serving_quantity)
  const unit = typeof p.serving_quantity_unit === 'string' ? p.serving_quantity_unit.toLowerCase() : 'g'
  return {
    kind: 'found',
    candidate: {
      name,
      brand,
      barcode,
      per100g: {
        kcal: Math.round(kcal),
        proteinG: round1(protein),
        carbsG: num(n['carbohydrates_100g']) === null ? null : round1(num(n['carbohydrates_100g']) as number),
        fatG: num(n['fat_100g']) === null ? null : round1(num(n['fat_100g']) as number),
      },
      servingG: serving !== null && serving > 0 && serving <= 2000 && (unit === 'g' || unit === 'ml') ? serving : null,
      libraryId: null,
    },
  }
}

export interface SearchHit {
  barcode: string
  name: string
  brand: string | null
}

/** Reads search results: `hits` (Search-a-licious) or `products` (legacy search). */
export function parseSearchHits(json: unknown): SearchHit[] {
  const body = (json ?? {}) as { hits?: unknown; products?: unknown }
  const list = Array.isArray(body.hits) ? body.hits : Array.isArray(body.products) ? body.products : []
  const seen = new Set<string>()
  const hits: SearchHit[] = []
  for (const item of list as Record<string, unknown>[]) {
    const barcode = typeof item.code === 'string' ? item.code : typeof item.code === 'number' ? String(item.code) : ''
    const name = text(item.product_name) ?? text(item.product_name_fr) ?? text(item.product_name_en)
    if (!barcode || !name || seen.has(barcode)) continue
    seen.add(barcode)
    hits.push({ barcode, name, brand: firstBrand(item.brands) })
  }
  return hits
}

// ─── Portions and logging ────────────────────────────────────────────────────

export interface PortionOption {
  label: string
  grams: number
}

export function portionOptions(c: FoodCandidate): PortionOption[] {
  const options: PortionOption[] = []
  if (c.servingG) {
    options.push({ label: `1 serving, ${c.servingG} g`, grams: c.servingG })
    options.push({ label: '2 servings', grams: c.servingG * 2 })
  }
  for (const g of [100, 200]) if (!options.some((o) => o.grams === g)) options.push({ label: `${g} g`, grams: g })
  return options
}

export const defaultGrams = (c: FoodCandidate): number => c.servingG ?? 100

/**
 * When an entry was eaten: now for today; for another day, that day at the
 * current clock time, so the timeline keeps the order you log in.
 */
export function loggedAtFor(date: LocalDate, now: Date): number {
  if (date === toLocalDate(now)) return now.getTime()
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds()).getTime()
}

export function entryFromCandidate(
  c: FoodCandidate,
  grams: number,
  opts: { id: string; foodId: string | null; loggedAt: number; source: FoodLogSource },
): FoodLogEntry {
  return {
    id: opts.id,
    foodId: opts.foodId,
    name: c.brand ? `${c.name}, ${c.brand}` : c.name,
    grams,
    loggedAt: opts.loggedAt,
    source: opts.source,
    ...macrosForGrams(c.per100g, grams),
  }
}

// ─── Library search ──────────────────────────────────────────────────────────

/** Lowercase without accents: "Crème fraîche" matches "creme". */
export const foldText = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()

/**
 * Your foods matching the search, names starting with it first. Empty search:
 * your most recently used foods.
 */
export function searchLibrary(foods: readonly Food[], term: string, max = 30): Food[] {
  const t = foldText(term)
  const recent = [...foods].sort((a, b) => b.updatedAt - a.updatedAt)
  if (t === '') return recent.slice(0, max)
  const words = t.split(/\s+/)
  const scored = recent
    .map((f) => ({ f, hay: foldText(`${f.name} ${f.brand ?? ''}`) }))
    .filter(({ hay }) => words.every((w) => hay.includes(w)))
    .sort((a, b) => Number(b.hay.startsWith(t)) - Number(a.hay.startsWith(t)))
  return scored.slice(0, max).map(({ f }) => f)
}

// ─── Forms ───────────────────────────────────────────────────────────────────

type Result<T, K extends string> = { ok: true; value: T } | { ok: false; errors: Partial<Record<K, string>> }

function field(
  text: string,
  { min, max, required, whole }: { min: number; max: number; required: boolean; whole?: boolean },
): number | null | 'error' {
  const n = parseNumber(text)
  if (n === null) return required ? 'error' : null
  if (n === 'invalid' || n < min || n > max || (whole && !Number.isInteger(n))) return 'error'
  return whole ? n : round1(n)
}

export function parseGrams(text: string): number | null {
  const g = field(text, { min: 1, max: 5000, required: true })
  return typeof g === 'number' ? g : null
}

export interface QuickAddForm {
  name: string
  kcal: string
  protein: string
}

export function parseQuickAdd(
  form: QuickAddForm,
): Result<{ name: string; kcal: number; proteinG: number }, keyof QuickAddForm> {
  const kcal = field(form.kcal, { min: 1, max: 5000, required: true, whole: true })
  const protein = field(form.protein, { min: 0, max: 500, required: false })
  const errors: Partial<Record<keyof QuickAddForm, string>> = {}
  if (kcal === 'error') errors.kcal = 'Enter whole calories, up to 5,000.'
  if (protein === 'error') errors.protein = 'Enter grams of protein, up to 500.'
  if (Object.keys(errors).length > 0 || typeof kcal !== 'number') return { ok: false, errors }
  return {
    ok: true,
    value: {
      name: form.name.trim().replace(/\s+/g, ' ') || 'Quick add',
      kcal,
      proteinG: typeof protein === 'number' ? protein : 0,
    },
  }
}

export interface NewFoodForm {
  name: string
  brand: string
  kcal: string
  protein: string
  carbs: string
  fat: string
  servingG: string
}

export interface ParsedNewFood {
  name: string
  brand: string | null
  per100g: Macros
  servingG: number | null
}

export function parseNewFood(form: NewFoodForm): Result<ParsedNewFood, keyof NewFoodForm> {
  const errors: Partial<Record<keyof NewFoodForm, string>> = {}
  const name = form.name.trim().replace(/\s+/g, ' ')
  if (name === '') errors.name = 'Give it a name.'
  const kcal = field(form.kcal, { min: 0, max: 900, required: true })
  const protein = field(form.protein, { min: 0, max: 100, required: true })
  const carbs = field(form.carbs, { min: 0, max: 100, required: false })
  const fat = field(form.fat, { min: 0, max: 100, required: false })
  const serving = field(form.servingG, { min: 1, max: 2000, required: false })
  if (kcal === 'error') errors.kcal = 'Per 100 g, between 0 and 900.'
  if (protein === 'error') errors.protein = 'Per 100 g, between 0 and 100.'
  if (carbs === 'error') errors.carbs = 'Per 100 g, between 0 and 100.'
  if (fat === 'error') errors.fat = 'Per 100 g, between 0 and 100.'
  if (serving === 'error') errors.servingG = 'In grams, up to 2,000.'
  if (Object.keys(errors).length > 0 || typeof kcal !== 'number' || typeof protein !== 'number') {
    return { ok: false, errors }
  }
  return {
    ok: true,
    value: {
      name,
      brand: form.brand.trim() || null,
      per100g: {
        kcal: Math.round(kcal),
        proteinG: protein,
        carbsG: typeof carbs === 'number' ? carbs : null,
        fatG: typeof fat === 'number' ? fat : null,
      },
      servingG: typeof serving === 'number' ? serving : null,
    },
  }
}
