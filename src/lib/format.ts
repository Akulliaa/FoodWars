let locale = 'en'

/** Called by the i18n provider so every formatter follows the chosen language. */
export function setFormatLang(lang: string) {
  locale = lang
}

export function money(amount: number | null | undefined, currency: string): string {
  if (amount == null) return '—'
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount))
  } catch {
    return `${Number(amount).toFixed(2)} ${currency}`
  }
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function date(iso: string): string {
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function monthName(month: number, style: 'long' | 'short' = 'long'): string {
  return new Date(2026, month - 1, 1).toLocaleDateString(locale, { month: style })
}

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

/** Remaining time split into units; null when the deadline has passed. */
export function remaining(iso: string, now = Date.now()): { d: number; h: number; m: number; s: number } | null {
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return null
  return {
    d: Math.floor(ms / 86_400_000),
    h: Math.floor((ms % 86_400_000) / 3_600_000),
    m: Math.floor((ms % 3_600_000) / 60_000),
    s: Math.floor((ms % 60_000) / 1000),
  }
}

export const score = (n: number | null) => (n == null ? '—' : n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }))

/** value for <input type="datetime-local"> in local time */
export function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
