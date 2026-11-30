import { describe, expect, it } from 'vitest'
import type { Food } from '../model/types'
import {
  defaultGrams,
  entryFromCandidate,
  foldText,
  loggedAtFor,
  parseGrams,
  parseNewFood,
  parseOffProduct,
  parseQuickAdd,
  parseSearchHits,
  portionOptions,
  searchLibrary,
  type FoodCandidate,
} from './food'

describe('parseOffProduct', () => {
  it('reads name, first brand, per-100 g macros and serving size', () => {
    const r = parseOffProduct(
      {
        status: 1,
        product: {
          product_name: 'Skyr nature',
          brands: 'Siggi’s, Arla',
          serving_quantity: '150',
          serving_quantity_unit: 'g',
          nutriments: { 'energy-kcal_100g': 63, proteins_100g: '11', carbohydrates_100g: 4, fat_100g: 0.2 },
        },
      },
      '7350025730048',
    )
    expect(r).toEqual({
      kind: 'found',
      candidate: {
        name: 'Skyr nature',
        brand: 'Siggi’s',
        barcode: '7350025730048',
        per100g: { kcal: 63, proteinG: 11, carbsG: 4, fatG: 0.2 },
        servingG: 150,
        libraryId: null,
      },
    })
  })

  it('converts kJ when kcal is missing', () => {
    const r = parseOffProduct({ status: 1, product: { product_name: 'Bar', nutriments: { energy_100g: 1674, proteins_100g: 20 } } }, '12345678')
    expect(r.kind === 'found' && r.candidate.per100g.kcal).toBe(400)
  })

  it('falls back to the French name', () => {
    const r = parseOffProduct(
      { status: 1, product: { product_name: '', product_name_fr: 'Lentilles', nutriments: { 'energy-kcal_100g': 116, proteins_100g: 9 } } },
      '12345678',
    )
    expect(r.kind === 'found' && r.candidate.name).toBe('Lentilles')
  })

  it('flags products with no calories or protein', () => {
    expect(parseOffProduct({ status: 1, product: { product_name: 'Mystery', nutriments: {} } }, '12345678')).toEqual({
      kind: 'incomplete',
      name: 'Mystery',
      brand: null,
      barcode: '12345678',
    })
  })

  it('reports not found', () => {
    expect(parseOffProduct({ status: 0, status_verbose: 'product not found' }, '12345678').kind).toBe('not_found')
    expect(parseOffProduct(null, '12345678').kind).toBe('not_found')
  })
})

describe('parseSearchHits', () => {
  it('reads Search-a-licious hits, including language-keyed names', () => {
    expect(
      parseSearchHits({
        hits: [
          { code: '1', product_name: 'Skyr', brands: ['Arla'] },
          { code: '2', product_name: { fr: 'Fromage blanc', en: 'Cottage' }, brands: 'Danone, X' },
          { code: '1', product_name: 'Duplicate' },
          { code: '3' },
        ],
      }),
    ).toEqual([
      { barcode: '1', name: 'Skyr', brand: 'Arla' },
      { barcode: '2', name: 'Fromage blanc', brand: 'Danone' },
    ])
  })

  it('reads legacy search results', () => {
    expect(parseSearchHits({ products: [{ code: '9', product_name: 'Oats' }] })).toEqual([
      { barcode: '9', name: 'Oats', brand: null },
    ])
  })
})

const skyr: FoodCandidate = {
  name: 'Skyr',
  brand: 'Arla',
  barcode: '1',
  per100g: { kcal: 63, proteinG: 11, carbsG: 4, fatG: 0.2 },
  servingG: 150,
  libraryId: null,
}

describe('portions', () => {
  it('offers servings first, then round amounts', () => {
    expect(portionOptions(skyr).map((o) => o.grams)).toEqual([150, 300, 100, 200])
    expect(portionOptions({ ...skyr, servingG: null }).map((o) => o.grams)).toEqual([100, 200])
    expect(defaultGrams(skyr)).toBe(150)
  })

  it('builds a log entry with macros for the portion', () => {
    expect(entryFromCandidate(skyr, 150, { id: 'e', foodId: 'off-1', loggedAt: 5, source: 'barcode' })).toEqual({
      id: 'e',
      foodId: 'off-1',
      name: 'Skyr, Arla',
      grams: 150,
      loggedAt: 5,
      source: 'barcode',
      kcal: 95,
      proteinG: 16.5,
      carbsG: 6,
      fatG: 0.3,
    })
  })
})

describe('loggedAtFor', () => {
  it('uses now for today and the same clock time on another day', () => {
    const now = new Date(2026, 10, 30, 13, 45, 10)
    expect(loggedAtFor('2026-11-30', now)).toBe(now.getTime())
    expect(loggedAtFor('2026-11-29', now)).toBe(new Date(2026, 10, 29, 13, 45, 10).getTime())
  })
})

describe('searchLibrary', () => {
  const food = (id: string, name: string, updatedAt: number, brand: string | null = null): Food => ({
    id,
    name,
    brand,
    barcode: null,
    per100g: { kcal: 0, proteinG: 0, carbsG: null, fatG: null },
    servingG: null,
    source: 'manual',
    updatedAt,
  })
  const foods = [food('a', 'Crème fraîche', 1), food('b', 'Skyr nature', 3, 'Arla'), food('c', 'Poulet skyr marinade', 2)]

  it('shows recent foods when the search is empty', () => {
    expect(searchLibrary(foods, '').map((f) => f.id)).toEqual(['b', 'c', 'a'])
  })

  it('ignores accents and case, and ranks names that start with the search first', () => {
    expect(searchLibrary(foods, 'creme').map((f) => f.id)).toEqual(['a'])
    expect(searchLibrary(foods, 'skyr').map((f) => f.id)).toEqual(['b', 'c'])
    expect(searchLibrary(foods, 'arla skyr').map((f) => f.id)).toEqual(['b'])
  })

  it('folds text', () => {
    expect(foldText('  Pâté ')).toBe('pate')
  })
})

describe('forms', () => {
  it('reads grams with a comma', () => {
    expect(parseGrams('62,5')).toBe(62.5)
    expect(parseGrams('0')).toBe(null)
    expect(parseGrams('')).toBe(null)
  })

  it('quick add needs calories; protein defaults to 0', () => {
    expect(parseQuickAdd({ name: '', kcal: '450', protein: '' })).toEqual({
      ok: true,
      value: { name: 'Quick add', kcal: 450, proteinG: 0 },
    })
    expect(parseQuickAdd({ name: 'Kebab', kcal: '', protein: '30' }).ok).toBe(false)
  })

  it('new food needs a name, calories and protein per 100 g', () => {
    const r = parseNewFood({ name: 'Chicken breast', brand: '', kcal: '165', protein: '31', carbs: '', fat: '3,6', servingG: '' })
    expect(r).toEqual({
      ok: true,
      value: {
        name: 'Chicken breast',
        brand: null,
        per100g: { kcal: 165, proteinG: 31, carbsG: null, fatG: 3.6 },
        servingG: null,
      },
    })
    const bad = parseNewFood({ name: '', brand: '', kcal: '1200', protein: '', carbs: '', fat: '', servingG: '' })
    expect(!bad.ok && Object.keys(bad.errors).sort()).toEqual(['kcal', 'name', 'protein'])
  })
})
