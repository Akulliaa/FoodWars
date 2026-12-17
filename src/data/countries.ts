// Each country is mapped to a climate profile. Seasonal months in produce.ts are expressed for
// the northern hemisphere; southern-hemisphere countries get them shifted by 6 months.
export type Climate = 'temperate' | 'mediterranean'

export interface Country {
  code: string
  name: string
  flag: string
  climate: Climate
  southern?: boolean
}

export const COUNTRIES: Country[] = [
  // Temperate northern hemisphere
  { code: 'FR', name: 'France', flag: '🇫🇷', climate: 'temperate' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪', climate: 'temperate' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭', climate: 'temperate' },
  { code: 'LU', name: 'Luxembourg', flag: '🇱🇺', climate: 'temperate' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', climate: 'temperate' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', climate: 'temperate' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹', climate: 'temperate' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', climate: 'temperate' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪', climate: 'temperate' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰', climate: 'temperate' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪', climate: 'temperate' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴', climate: 'temperate' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮', climate: 'temperate' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱', climate: 'temperate' },
  { code: 'CZ', name: 'Czechia', flag: '🇨🇿', climate: 'temperate' },
  { code: 'HU', name: 'Hungary', flag: '🇭🇺', climate: 'temperate' },
  { code: 'RO', name: 'Romania', flag: '🇷🇴', climate: 'temperate' },
  { code: 'US', name: 'United States', flag: '🇺🇸', climate: 'temperate' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', climate: 'temperate' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', climate: 'temperate' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', climate: 'temperate' },
  // Mediterranean northern hemisphere
  { code: 'ES', name: 'Spain', flag: '🇪🇸', climate: 'mediterranean' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', climate: 'mediterranean' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', climate: 'mediterranean' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷', climate: 'mediterranean' },
  { code: 'HR', name: 'Croatia', flag: '🇭🇷', climate: 'mediterranean' },
  { code: 'MT', name: 'Malta', flag: '🇲🇹', climate: 'mediterranean' },
  { code: 'CY', name: 'Cyprus', flag: '🇨🇾', climate: 'mediterranean' },
  { code: 'TR', name: 'Türkiye', flag: '🇹🇷', climate: 'mediterranean' },
  { code: 'MA', name: 'Morocco', flag: '🇲🇦', climate: 'mediterranean' },
  { code: 'TN', name: 'Tunisia', flag: '🇹🇳', climate: 'mediterranean' },
  { code: 'DZ', name: 'Algeria', flag: '🇩🇿', climate: 'mediterranean' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱', climate: 'mediterranean' },
  { code: 'LB', name: 'Lebanon', flag: '🇱🇧', climate: 'mediterranean' },
  // Southern hemisphere
  { code: 'AU', name: 'Australia', flag: '🇦🇺', climate: 'temperate', southern: true },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', climate: 'temperate', southern: true },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', climate: 'temperate', southern: true },
  { code: 'UY', name: 'Uruguay', flag: '🇺🇾', climate: 'temperate', southern: true },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', climate: 'mediterranean', southern: true },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', climate: 'mediterranean', southern: true },
]

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function getCountry(code: string | null | undefined): Country | undefined {
  return code ? BY_CODE.get(code) : undefined
}
