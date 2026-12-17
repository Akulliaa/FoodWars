import { useState, type FormEvent } from 'react'
import { supabase, errMsg } from '../lib/supabase.ts'
import { USERNAME_RE, normalizeUsername, usernameToEmail } from '../lib/config.ts'
import CountrySelect from '../components/CountrySelect.tsx'

type Mode = 'signin' | 'signup'

function guessCountry(): string {
  const region = navigator.language.split('-')[1]?.toUpperCase()
  return region && region.length === 2 ? region : 'FR'
}

/** Turn Supabase's email-centric messages into username wording. */
function friendlyError(e: unknown): string {
  const msg = errMsg(e)
  if (/already registered|already exists/i.test(msg)) return 'This username is already taken.'
  if (/invalid login credentials/i.test(msg)) return 'Wrong username or password.'
  if (/email not confirmed/i.test(msg))
    return 'This account is waiting for an email confirmation. The league admin must turn off "Confirm email" in Supabase (see README).'
  if (/email.*invalid|invalid.*email/i.test(msg)) return 'Username not accepted — use 3-24 letters, digits, ".", "_" or "-".'
  return msg
}

export default function Login() {
  const [mode, setMode] = useState<Mode>('signin')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [country, setCountry] = useState(guessCountry)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const email = usernameToEmail(username)
    if (mode === 'signup' && !USERNAME_RE.test(normalizeUsername(username))) {
      return setError('Username: 3-24 characters, lowercase letters, digits, ".", "_" or "-" (start with a letter or digit).')
    }
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: username.trim(), country } },
        })
        if (error) throw error
        if (!data.session)
          setError('Account created, but Supabase is still asking for an email confirmation. The admin must turn off "Confirm email" in Supabase (see README).')
      }
    } catch (err) {
      setError(friendlyError(err))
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
          <button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError('') }}>Sign in</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setError('') }}>Create account</button>
        </div>
        <form onSubmit={submit} className="stack">
          <label>
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={mode === 'signin' ? 254 : 24}
              required
            />
          </label>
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
          {mode === 'signup' && (
            <label>
              Country (used to pick ingredients in season where you live)
              <CountrySelect value={country} onChange={setCountry} />
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <button className="primary" disabled={busy}>{mode === 'signin' ? 'Sign in' : 'Create account'}</button>
          {mode === 'signin' && (
            <p className="muted small">Forgot your password? Ask your league admin to reset it (see README).</p>
          )}
        </form>
      </div>
    </main>
  )
}
