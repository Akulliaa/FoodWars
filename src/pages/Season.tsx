import { useState } from 'react'
import { useAuth } from '../lib/auth.tsx'
import CountrySelect from '../components/CountrySelect.tsx'
import { PRODUCE, CATEGORY_LABEL, type Category } from '../data/produce.ts'
import { isInSeason } from '../data/season.ts'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function SeasonPage() {
  const { profile } = useAuth()
  const [country, setCountry] = useState(profile?.country ?? 'FR')
  const [month, setMonth] = useState(new Date().getMonth() + 1)

  const inSeason = PRODUCE.filter((p) => isInSeason(p, country, month))
  const byCat = new Map<Category, typeof inSeason>()
  for (const p of inSeason) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p])

  return (
    <div>
      <h1>What's in season?</h1>
      <div className="row wrap">
        <label>
          Country
          <CountrySelect value={country} onChange={setCountry} />
        </label>
        <label>
          Month
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">{inSeason.length} ingredients can be drawn for this country in {MONTHS[month - 1]}.</p>
      {[...byCat.entries()].map(([cat, items]) => (
        <section key={cat}>
          <h3>{CATEGORY_LABEL[cat]}</h3>
          <div className="season-grid">
            {items.map((p) => (
              <div key={p.id} className="season-item">
                <span className="emoji">{p.emoji}</span>
                <span>{p.name}</span>
                <div className="months" aria-label="months in season">
                  {MONTHS.map((m, i) => (
                    <span key={m} title={m} className={isInSeason(p, country, i + 1) ? 'on' : ''} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
