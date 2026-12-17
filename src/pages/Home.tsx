import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import { useI18n } from '../i18n/index.tsx'
import type { League } from '../lib/types.ts'
import { Flame } from '../components/Logo.tsx'

interface Row {
  role: 'admin' | 'member'
  leagues: League
}

const CURRENCIES = ['EUR', 'CHF', 'GBP', 'USD', 'CAD', 'AUD', 'NZD', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'JPY', 'MAD', 'TND']

export default function Home() {
  const { session } = useAuth()
  const { t } = useI18n()
  const nav = useNavigate()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('EUR')
  const [budget, setBudget] = useState('10')
  const [code, setCode] = useState('')

  useEffect(() => {
    supabase
      .from('league_members')
      .select('role, leagues(*)')
      .eq('user_id', session!.user.id)
      .then(({ data, error }) => {
        if (error) setError(errMsg(error))
        setRows((data as unknown as Row[]) ?? [])
      })
  }, [session])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    const { data, error } = await supabase.rpc('create_league', { p_name: name.trim(), p_currency: currency, p_budget: Number(budget) })
    if (error) return setError(errMsg(error))
    nav(`/league/${data}`)
  }

  async function join(e: FormEvent) {
    e.preventDefault()
    setError('')
    const { data, error } = await supabase.rpc('join_league', { p_code: code })
    if (error) return setError(errMsg(error))
    nav(`/league/${data}`)
  }

  return (
    <div>
      <h1 className="fire-text">{t.home.title}</h1>
      {error && <p className="error">{error}</p>}
      {rows === null ? (
        <p className="muted">{t.common.loading}</p>
      ) : rows.length === 0 ? (
        <p className="muted">{t.home.empty}</p>
      ) : (
        <div className="grid">
          {rows.map((r) => (
            <Link key={r.leagues.id} to={`/league/${r.leagues.id}`} className="card league-card rise">
              <span style={{ width: 44, height: 44, flex: 'none' }}><Flame /></span>
              <span>
                <h3>{r.leagues.name}</h3>
                <span className="muted small">{r.role === 'admin' ? `👑 ${t.home.adminRole}` : t.home.memberRole}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="grid two">
        <form className="card stack" onSubmit={create}>
          <h3>{t.home.createTitle}</h3>
          <label>
            {t.home.name}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.home.namePlaceholder} maxLength={60} required />
          </label>
          <div className="row">
            <label className="grow">
              {t.home.defaultBudget}
              <input type="number" min="1" step="0.5" value={budget} onChange={(e) => setBudget(e.target.value)} required />
            </label>
            <label>
              {t.home.currency}
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <button className="primary">{t.home.create}</button>
        </form>
        <form className="card stack" onSubmit={join}>
          <h3>{t.home.joinTitle}</h3>
          <label>
            {t.home.code}
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3" maxLength={6} required style={{ fontFamily: 'var(--display)', letterSpacing: '0.2em', fontSize: '1.3rem' }} />
          </label>
          <button className="primary">{t.home.join}</button>
        </form>
      </div>
    </div>
  )
}
