import { COUNTRIES } from '../data/countries.ts'

export default function CountrySelect({ value, onChange, id }: { value: string; onChange: (code: string) => void; id?: string }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} required>
      {[...COUNTRIES]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => (
          <option key={c.code} value={c.code}>
            {c.flag} {c.name}
          </option>
        ))}
    </select>
  )
}
