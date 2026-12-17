import { useState, type FormEvent } from 'react'
import { supabase, errMsg } from '../lib/supabase.ts'
import CountrySelect from '../components/CountrySelect.tsx'

type Mode = 'signin' | 'signup' | 'reset'

function guessCountry(): string {
  const region = navigator.language.split('-')[1]?.toUpperCase()
  return region && region.length === 2 ? region : 'FR'
}

export default function Login() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [country, setCountry] = useState(guessCountry)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const redirectTo = window.location.origin + window.location.pathname

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name.trim(), country }, emailRedirectTo: redirectTo },
        })
        if (error) throw error
        if (!data.session) setInfo('Check your inbox to confirm your email, then sign in.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
        if (error) throw error
        setInfo('If this email has an account, a login link is on its way. Change your password from your profile once in.')
      }
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="container narrow">
      <div className="hero">
        <h1>🍳 FoodWars</h1>
        <p className="muted">One seasonal ingredient. One week. One budget. May the best plate win.</p>
      </div>
      <div className="card">
        <div className="tabs">
          <button className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>Sign in</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Create account</button>
        </div>
        <form onSubmit={submit} className="stack">
          {mode === 'signup' && (
            <>
              <label>
                Display name
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
              </label>
              <label>
                Country (used to pick ingredients in season where you live)
                <CountrySelect value={country} onChange={setCountry} />
              </label>
            </>
          )}
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          {mode !== 'reset' && (
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </label>
          )}
          {error && <p className="error">{error}</p>}
          {info && <p className="info">{info}</p>}
          <button className="primary" disabled={busy}>
            {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send login link'}
          </button>
          {mode === 'signin' && (
            <button type="button" className="link" onClick={() => setMode('reset')}>Forgot password?</button>
          )}
        </form>
      </div>
    </main>
  )
}
