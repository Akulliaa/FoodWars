import { useState, type FormEvent } from 'react'
import { supabase, errMsg } from '../lib/supabase.ts'
import { USERNAME_RE, normalizeUsername, usernameToEmail } from '../lib/config.ts'
import { useI18n } from '../i18n/index.tsx'
import type { Dict } from '../i18n/en.ts'
import CountrySelect from '../components/CountrySelect.tsx'
import Logo from '../components/Logo.tsx'
import LangToggle from '../components/LangToggle.tsx'
import IngredientIcon from '../components/IngredientIcon.tsx'

type Mode = 'signin' | 'signup'

function guessCountry(): string {
  const region = navigator.language.split('-')[1]?.toUpperCase()
  return region && region.length === 2 ? region : 'FR'
}

/** Turn Supabase's email-centric messages into username wording. */
function friendlyError(e: unknown, t: Dict): string {
  const msg = errMsg(e)
  if (/already registered|already exists/i.test(msg)) return t.login.taken
  if (/invalid login credentials/i.test(msg)) return t.login.wrong
  if (/email not confirmed/i.test(msg)) return t.login.notConfirmed
  if (/email.*invalid|invalid.*email/i.test(msg)) return t.login.invalid
  return msg
}

export default function Login() {
  const { t } = useI18n()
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
    if (mode === 'signup' && !USERNAME_RE.test(normalizeUsername(username))) return setError(t.login.usernameRules)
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
        if (!data.session) setError(t.login.confirmStillOn)
      }
    } catch (err) {
      setError(friendlyError(err, t))
    } finally {
      setBusy(false)
    }
  }

  const switchTo = (m: Mode) => {
    setMode(m)
    setError('')
  }

  return (
    <main className="container narrow">
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}><LangToggle /></div>
      <div className="hero">
        <span className="watermark" aria-hidden="true">対決</span>
        <Logo big />
        <p className="tagline">{t.brandTagline}</p>
        <div className="hero-icons" aria-hidden="true">
          <IngredientIcon id="leek" size={58} />
          <IngredientIcon id="porcini" size={70} burst />
          <IngredientIcon id="strawberry" size={58} />
        </div>
      </div>
      <div className="card rise">
        <div className="tabs">
          <button className={mode === 'signin' ? 'active' : ''} onClick={() => switchTo('signin')}>{t.login.signIn}</button>
          <button className={mode === 'signup' ? 'active' : ''} onClick={() => switchTo('signup')}>{t.login.signUp}</button>
        </div>
        <form onSubmit={submit} className="stack">
          <label>
            {t.login.username}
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
            {t.login.password}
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
              {t.login.countryLabel}
              <CountrySelect value={country} onChange={setCountry} />
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <button className="primary big" disabled={busy}>{mode === 'signin' ? t.login.enter : t.login.signUp}</button>
          {mode === 'signin' && <p className="muted small">{t.login.forgot}</p>}
        </form>
      </div>
    </main>
  )
}
