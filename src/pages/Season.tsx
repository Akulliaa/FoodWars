import { useState } from 'react'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import { monthName } from '../lib/format.ts'
import CountrySelect from '../components/CountrySelect.tsx'
import IngredientIcon from '../components/IngredientIcon.tsx'
import { PRODUCE, produceName, type Category, type Produce } from '../data/produce.ts'
import { isInSeason } from '../data/season.ts'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

export default function SeasonPage() {
  const { profile } = useAuth()
  const { t, lang } = useI18n()
  const [country, setCountry] = useState(profile?.country ?? 'FR')
  const [month, setMonth] = useState(new Date().getMonth() + 1)

  const inSeason = PRODUCE.filter((p) => isInSeason(p, country, month)).sort((a, b) => produceName(a, lang).localeCompare(produceName(b, lang), lang))
  const byCat = new Map<Category, Produce[]>()
  for (const p of inSeason) byCat.set(p.category, [...(byCat.get(p.category) ?? []), p])

  return (
    <div>
      <h1 className="fire-text">{t.season.title}</h1>
      <div className="row wrap">
        <label>
          {t.common.country}
          <CountrySelect value={country} onChange={setCountry} />
        </label>
        <label>
          {t.common.month}
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m) => (
              <option key={m} value={m}>{monthName(m)}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">{t.season.count(inSeason.length, monthName(month))}</p>
      {[...byCat.entries()].map(([cat, items]) => (
        <section key={cat}>
          <h2>{t.categories[cat]}</h2>
          <div className="season-grid">
            {items.map((p) => (
              <div key={p.id} className="season-item">
                <IngredientIcon id={p.id} size={52} />
                <span className="sname">{produceName(p, lang)}</span>
                <div className="months" aria-hidden="true">
                  {MONTHS.map((m) => (
                    <span key={m} title={monthName(m, 'short')} className={`${isInSeason(p, country, m) ? 'on' : ''}${m === month ? ' now' : ''}`} />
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
