import { getCountry } from './countries.ts'
import { PRODUCE, type Category, type Produce } from './produce.ts'

/** Converts a local calendar month to the equivalent northern-hemisphere month. */
function toNorthernMonth(month: number, southern: boolean | undefined): number {
  return southern ? ((month + 5) % 12) + 1 : month
}

export function isInSeason(item: Produce, countryCode: string, month: number): boolean {
  const country = getCountry(countryCode)
  if (!country) return false
  const months = country.climate === 'mediterranean' ? (item.m ?? item.t) : item.t
  return months.includes(toNorthernMonth(month, country.southern))
}

/**
 * Ingredients available in every given country during every given month.
 * A duel lasts a week and can straddle two months, so callers pass both months.
 */
export function commonSeasonal(
  countryCodes: string[],
  months: number[],
  categories?: Category[],
): Produce[] {
  const codes = [...new Set(countryCodes)].filter((c) => getCountry(c))
  if (codes.length === 0 || months.length === 0) return []
  return PRODUCE.filter(
    (p) =>
      (!categories || categories.length === 0 || categories.includes(p.category)) &&
      codes.every((c) => months.every((mo) => isInSeason(p, c, mo))),
  )
}

export interface DrawOptions {
  /** ids drawn recently: avoided unless nothing else is left */
  exclude?: string[]
  categories?: Category[]
  rng?: () => number
}

export interface DrawResult {
  item: Produce
  pool: Produce[]
}

export function drawIngredient(
  countryCodes: string[],
  months: number[],
  { exclude = [], categories, rng = secureRandom }: DrawOptions = {},
): DrawResult | null {
  const all = commonSeasonal(countryCodes, months, categories)
  if (all.length === 0) return null
  const fresh = all.filter((p) => !exclude.includes(p.id))
  const pool = fresh.length > 0 ? fresh : all
  const item = pool[Math.floor(rng() * pool.length) % pool.length]
  return { item, pool }
}

/** Months (1..12) covered by the period [start, end] — usually 1 or 2 months for a weekly duel. */
export function monthsBetween(start: Date, end: Date): number[] {
  const out: number[] = []
  const d = new Date(start.getFullYear(), start.getMonth(), 1)
  const last = new Date(end.getFullYear(), end.getMonth(), 1)
  while (d <= last && out.length < 12) {
    out.push(d.getMonth() + 1)
    d.setMonth(d.getMonth() + 1)
  }
  return out
}

function secureRandom(): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] / 2 ** 32
}
