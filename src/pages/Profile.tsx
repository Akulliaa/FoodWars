import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import { emailToUsername } from '../lib/config.ts'
import { useI18n } from '../i18n/index.tsx'
import CountrySelect from '../components/CountrySelect.tsx'
import ChefAvatar from '../components/ChefAvatar.tsx'
import LangToggle from '../components/LangToggle.tsx'

export default function ProfilePage() {
  const { session, profile, refreshProfile } = useAuth()
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [country, setCountry] = useState('FR')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (profile) {
      setName(profile.display_name)
      setCountry(profile.country)
    }
  }, [profile])

  async function save(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    setError('')
    const { error } = await supabase.from('profiles').upsert({ id: session!.user.id, display_name: name.trim(), country })
    if (error) return setError(errMsg(error))
    await refreshProfile()
    setMsg(t.profile.saved)
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    setError('')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setError(errMsg(error))
    setPassword('')
    setMsg(t.profile.passwordUpdated)
  }

  return (
    <div className="narrow">
      <div className="row center-y" style={{ gap: '1rem', marginTop: '1rem' }}>
        <ChefAvatar id={session!.user.id} name={name || '?'} country={country} size={72} />
        <h1>{t.profile.title}</h1>
      </div>
      <form className="card stack" onSubmit={save}>
        <label>
          {t.profile.displayName}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        </label>
        <label>
          {t.common.country}
          <CountrySelect value={country} onChange={setCountry} />
        </label>
        <p className="muted small">{t.profile.countryHelp}</p>
        <button className="primary">{t.common.save}</button>
      </form>
      <div className="card row center-y space">
        <span className="kicker">{t.profile.language}</span>
        <LangToggle />
      </div>
      <form className="card stack" onSubmit={changePassword}>
        <label>
          {t.profile.newPassword}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete="new-password" />
        </label>
        <button>{t.profile.changePassword}</button>
      </form>
      {msg && <p className="info">{msg}</p>}
      {error && <p className="error">{error}</p>}
      <p className="muted small">{t.profile.username(emailToUsername(session?.user.email))}</p>
    </div>
  )
}
