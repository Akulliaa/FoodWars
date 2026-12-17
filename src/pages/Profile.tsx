import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import CountrySelect from '../components/CountrySelect.tsx'
import { emailToUsername } from '../lib/config.ts'

export default function ProfilePage() {
  const { session, profile, refreshProfile } = useAuth()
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
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: session!.user.id, display_name: name.trim(), country })
    if (error) return setError(errMsg(error))
    await refreshProfile()
    setMsg('Profile saved.')
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setMsg('')
    setError('')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setError(errMsg(error))
    setPassword('')
    setMsg('Password updated.')
  }

  return (
    <div className="narrow">
      <h1>Your profile</h1>
      <form className="card stack" onSubmit={save}>
        <label>
          Display name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        </label>
        <label>
          Country
          <CountrySelect value={country} onChange={setCountry} />
        </label>
        <p className="muted small">Your country decides which ingredients are in season for you. New duels only pick ingredients in season for every member of the league.</p>
        <button className="primary">Save</button>
      </form>
      <form className="card stack" onSubmit={changePassword}>
        <label>
          New password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete="new-password" />
        </label>
        <button>Change password</button>
      </form>
      {msg && <p className="info">{msg}</p>}
      {error && <p className="error">{error}</p>}
      <p className="muted small">Username: <strong>{emailToUsername(session?.user.email)}</strong> (you sign in with this; your display name above is what others see)</p>
    </div>
  )
}
