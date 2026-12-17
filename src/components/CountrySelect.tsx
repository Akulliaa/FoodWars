import { COUNTRIES } from '../data/countries.ts'
import { countryName } from '../lib/format.ts'
import { useI18n } from '../i18n/index.tsx'

export default function CountrySelect({ value, onChange, id }: { value: string; onChange: (code: string) => void; id?: string }) {
  const { lang } = useI18n()
  const options = COUNTRIES.map((c) => ({ ...c, label: countryName(c.code) })).sort((a, b) => a.label.localeCompare(b.label, lang))
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} required>
      {options.map((c) => (
        <option key={c.code} value={c.code}>
          {c.flag} {c.label}
        </option>
      ))}
    </select>
  )
}
