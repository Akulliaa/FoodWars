import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, errMsg } from '../lib/supabase.ts'
import { useAuth } from '../lib/auth.tsx'
import { drawIngredient, monthsBetween, type DrawResult } from '../data/season.ts'
import { CATEGORY_LABEL, type Category } from '../data/produce.ts'
import { getCountry } from '../data/countries.ts'
import { toLocalInput } from '../lib/format.ts'
import type { Duel, League } from '../lib/types.ts'

const ALL_CATS = Object.keys(CATEGORY_LABEL) as Category[]

export default function DrawPanel({ league, countries, pastDuels }: { league: League; countries: string[]; pastDuels: Duel[] }) {
  const { session } = useAuth()
  const nav = useNavigate()
  const [cats, setCats] = useState<Category[]>(['vegetable', 'fruit', 'mushroom', 'seafood', 'nut'])
  const [budget, setBudget] = useState(String(league.default_budget))
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 7 * 86_400_000)
    d.setHours(20, 0, 0, 0)
    return toLocalInput(d)
  })
  const [result, setResult] = useState<DrawResult | null>(null)
  const [rolling, setRolling] = useState(false)
  const [error, setError] = useState('')

  const uniqueCountries = useMemo(() => [...new Set(countries)], [countries])
  // don't repeat the last 10 ingredients of this league
  const recent = useMemo(() => pastDuels.slice(0, 10).map((d) => d.ingredient_id), [pastDuels])

  function draw() {
    setError('')
    const months = monthsBetween(new Date(), new Date(deadline))
    const res = drawIngredient(uniqueCountries, months, { exclude: recent, categories: cats })
    if (!res) {
      setResult(null)
      setError('No ingredient is in season for every member in those categories/months. Try enabling more categories.')
      return
    }
    // tiny slot-machine effect
    setRolling(true)
    let i = 0
    const timer = setInterval(() => {
      setResult({ item: res.pool[Math.floor(Math.random() * res.pool.length)], pool: res.pool })
      if (++i > 12) {
        clearInterval(timer)
        setResult(res)
        setRolling(false)
      }
    }, 70)
  }

  async function launch(e: FormEvent) {
    e.preventDefault()
    if (!result) return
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
    if (error) return setError(errMsg(error))
    nav(`/duel/${data.id}`)
  }

  return (
    <form className="card stack draw-panel" onSubmit={launch}>
      <h3>🎲 Start a new duel</h3>
      <p className="muted small">
        The ingredient is drawn from what's in season in every member's country:{' '}
        {uniqueCountries.map((c) => getCountry(c)?.flag ?? c).join(' ')}
      </p>
      <div className="chips">
        {ALL_CATS.map((c) => (
          <label key={c} className="chip">
            <input
              type="checkbox"
              checked={cats.includes(c)}
              onChange={(e) => setCats(e.target.checked ? [...cats, c] : cats.filter((x) => x !== c))}
            />
            {CATEGORY_LABEL[c]}
          </label>
        ))}
      </div>
      <div className="row wrap">
        <label>
          Budget ({league.currency})
          <input type="number" min="1" step="0.5" value={budget} onChange={(e) => setBudget(e.target.value)} required />
        </label>
        <label>
          Cooking deadline
          <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
        </label>
      </div>
      <button type="button" onClick={draw} disabled={rolling}>
        {result ? '🔁 Draw again' : '🎲 Draw the ingredient'}
      </button>
      {result && (
        <div className={`ingredient-reveal ${rolling ? 'rolling' : ''}`}>
          <span className="emoji big">{result.item.emoji}</span>
          <strong>{result.item.name}</strong>
          {!rolling && <span className="muted small">picked among {result.pool.length} seasonal ingredients</span>}
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={!result || rolling}>
        🚀 Launch the duel
      </button>
    </form>
  )
}
