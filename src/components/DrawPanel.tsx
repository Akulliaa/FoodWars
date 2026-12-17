import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, errMsg } from '../lib/supabase.ts'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import { drawIngredient, monthsBetween, type DrawResult } from '../data/season.ts'
import { CATEGORY_LABEL, produceName, type Category, type Produce } from '../data/produce.ts'
import { getCountry } from '../data/countries.ts'
import { toLocalInput } from '../lib/format.ts'
import type { Duel, League } from '../lib/types.ts'
import IngredientIcon from './IngredientIcon.tsx'

const ALL_CATS = Object.keys(CATEGORY_LABEL) as Category[]
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function DrawPanel({ league, countries, pastDuels }: { league: League; countries: string[]; pastDuels: Duel[] }) {
  const { session } = useAuth()
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const [cats, setCats] = useState<Category[]>(['vegetable', 'fruit', 'mushroom', 'seafood', 'nut'])
  const [budget, setBudget] = useState(String(league.default_budget))
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 7 * 86_400_000)
    d.setHours(20, 0, 0, 0)
    return toLocalInput(d)
  })
  const [result, setResult] = useState<DrawResult | null>(null)
  const [shown, setShown] = useState<Produce | null>(null)
  const [phase, setPhase] = useState<'idle' | 'rolling' | 'done'>('idle')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const uniqueCountries = useMemo(() => [...new Set(countries)], [countries])
  // don't repeat the last 10 ingredients of this league
  const recent = useMemo(() => pastDuels.slice(0, 10).map((d) => d.ingredient_id), [pastDuels])

  function draw() {
    setError('')
    const months = monthsBetween(new Date(), new Date(deadline))
    const res = drawIngredient(uniqueCountries, months, { exclude: recent, categories: cats })
    if (!res) {
      setResult(null)
      setPhase('idle')
      setError(t.draw.noPool)
      return
    }
    setResult(res)
    if (reducedMotion()) {
      setShown(res.item)
      setPhase('done')
      return
    }
    // slot-machine: cycle through the pool, slowing down, then slam the winner in
    setPhase('rolling')
    let delay = 55
    const tick = () => {
      setShown(res.pool[Math.floor(Math.random() * res.pool.length)])
      delay *= 1.12
      if (delay < 330) timer.current = window.setTimeout(tick, delay)
      else {
        setShown(res.item)
        setPhase('done')
      }
    }
    tick()
  }

  async function launch(e?: FormEvent) {
    e?.preventDefault()
    if (!result) return
    setBusy(true)
    setError('')
    const { data, error } = await supabase
      .from('duels')
      .insert({
        league_id: league.id,
        ingredient_id: result.item.id,
        ingredient_name: result.item.name,
        budget: Number(budget),
        cook_deadline: new Date(deadline).toISOString(),
        countries: uniqueCountries,
        pool_size: result.pool.length,
        created_by: session!.user.id,
      })
      .select('id')
      .single()
    setBusy(false)
    if (error) {
      setPhase('idle')
      return setError(errMsg(error))
    }
    nav(`/duel/${data.id}`)
  }

  return (
    <>
      <form className="card stack" onSubmit={launch}>
        <h3>🎲 {t.draw.title}</h3>
        <p className="muted small">
          {t.draw.poolInfo} {uniqueCountries.map((c) => getCountry(c)?.flag ?? c).join(' ')}
        </p>
        <div className="chips">
          {ALL_CATS.map((c) => (
            <label key={c} className="chip">
              <input type="checkbox" checked={cats.includes(c)} onChange={(e) => setCats(e.target.checked ? [...cats, c] : cats.filter((x) => x !== c))} />
              {t.categories[c]}
            </label>
          ))}
        </div>
        <div className="row wrap">
          <label>
            {t.draw.budgetLabel(league.currency)}
            <input type="number" min="1" step="0.5" value={budget} onChange={(e) => setBudget(e.target.value)} required />
          </label>
          <label>
            {t.draw.deadline}
            <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <div>
          <button type="button" className="primary big" onClick={draw}>🔥 {t.draw.draw}</button>
        </div>
      </form>

      {phase !== 'idle' && shown && (
        <div className={`reveal-overlay ${phase}`} role="dialog" aria-modal="true" aria-live="polite">
          <div className="reveal-content">
            <span className="kicker">{t.draw.revealKicker}</span>
            <IngredientIcon key={phase === 'done' ? 'final' : 'roll'} id={shown.id} burst alt={produceName(shown, lang)} />
            <h1 className="reveal-name steel-text" key={phase === 'done' ? shown.id : 'rolling'}>
              {phase === 'done' ? produceName(shown, lang) : '???'}
            </h1>
            {phase === 'done' && result && (
              <>
                <span className="muted small">{t.draw.pickedAmong(result.pool.length)}</span>
                <div className="reveal-actions">
                  <button type="button" className="primary big" disabled={busy} onClick={() => void launch()}>🚀 {t.draw.launch}</button>
                  <button type="button" onClick={draw} disabled={busy}>🔁 {t.draw.drawAgain}</button>
                  <button type="button" onClick={() => setPhase('idle')} disabled={busy}>{t.draw.close}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
