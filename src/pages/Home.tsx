import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import type { League } from '../lib/types.ts'

interface Row {
  role: 'admin' | 'member'
  leagues: League
}

export default function Home() {
  const { session } = useAuth()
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
      <h1>Your leagues</h1>
      {error && <p className="error">{error}</p>}
      {rows === null ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="muted">You're not in any league yet. Create one and share the invite code with your friends, or join one below.</p>
      ) : (
        <div className="grid">
          {rows.map((r) => (
            <Link key={r.leagues.id} to={`/league/${r.leagues.id}`} className="card league-card">
              <h3>{r.leagues.name}</h3>
              <span className="muted small">{r.role === 'admin' ? '👑 admin' : 'member'}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="grid two">
        <form className="card stack" onSubmit={create}>
          <h3>Create a league</h3>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunday Chefs" maxLength={60} required />
          </label>
          <div className="row">
            <label>
              Default budget
              <input type="number" min="1" step="0.5" value={budget} onChange={(e) => setBudget(e.target.value)} required />
            </label>
            <label>
              Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {['EUR', 'CHF', 'GBP', 'USD', 'CAD', 'AUD', 'NZD', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'JPY', 'MAD', 'TND'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="primary">Create</button>
        </form>
        <form className="card stack" onSubmit={join}>
          <h3>Join a league</h3>
          <label>
            Invite code
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A1B2C3" maxLength={6} required />
          </label>
          <button className="primary">Join</button>
        </form>
      </div>
    </div>
  )
}
