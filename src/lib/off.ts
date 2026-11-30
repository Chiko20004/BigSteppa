import { parseOffProduct, parseSearchHits, type ParsedProduct, type SearchHit } from '../logic/food'

/**
 * Open Food Facts, called straight from the phone. Their limits per phone:
 * 15 product lookups and 10 searches a minute, so search only runs when you
 * tap the search button, never as you type.
 */

export type OffError = 'offline' | 'rate_limited' | 'unavailable'

export const OFF_ERROR_TEXT: Record<OffError, string> = {
  offline: 'No connection. Your saved foods still work offline.',
  rate_limited: 'Open Food Facts asks for a short pause. Try again in a minute.',
  unavailable: 'Open Food Facts didn’t answer. Try again, or add the food yourself.',
}

const PRODUCT_FIELDS = [
  'code',
  'product_name',
  'product_name_fr',
  'product_name_en',
  'generic_name',
  'brands',
  'nutriments',
  'serving_quantity',
  'serving_quantity_unit',
].join(',')

const TIMEOUT_MS = 10_000

async function getJson(url: string): Promise<{ ok: true; status: number; json: unknown } | { ok: false; error: OffError }> {
  if (!navigator.onLine) return { ok: false, error: 'offline' }
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (res.status === 429) return { ok: false, error: 'rate_limited' }
    if (res.status >= 500) return { ok: false, error: 'unavailable' }
    return { ok: true, status: res.status, json: await res.json().catch(() => null) }
  } catch {
    return { ok: false, error: navigator.onLine ? 'unavailable' : 'offline' }
  } finally {
    window.clearTimeout(timer)
  }
}

export async function fetchProduct(
  barcode: string,
): Promise<{ ok: true; product: ParsedProduct } | { ok: false; error: OffError }> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${PRODUCT_FIELDS}`
  const res = await getJson(url)
  if (!res.ok) return res
  if (res.status === 404) return { ok: true, product: { kind: 'not_found' } }
  return { ok: true, product: parseOffProduct(res.json, barcode) }
}

/** Full-text search: Search-a-licious first, the legacy search if that fails. */
export async function searchProducts(term: string): Promise<{ ok: true; hits: SearchHit[] } | { ok: false; error: OffError }> {
  const q = encodeURIComponent(term.trim())
  const modern = await getJson(
    `https://search.openfoodfacts.org/search?q=${q}&langs=fr&langs=en&page_size=20&fields=code,product_name,product_name_fr,product_name_en,brands`,
  )
  if (modern.ok && modern.status === 200) {
    const hits = parseSearchHits(modern.json)
    if (hits.length > 0 || (modern.json as { hits?: unknown } | null)?.hits) return { ok: true, hits }
  }
  if (!modern.ok && modern.error !== 'unavailable') return modern

  const legacy = await getJson(
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_fr,brands`,
  )
  if (!legacy.ok) return legacy
  return { ok: true, hits: parseSearchHits(legacy.json) }
}
