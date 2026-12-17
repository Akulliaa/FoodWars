import { HashRouter, Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth.tsx'
import { isConfigured, supabase } from './lib/supabase.ts'
import { getCountry } from './data/countries.ts'
import Login from './pages/Login.tsx'
import Home from './pages/Home.tsx'
import LeaguePage from './pages/League.tsx'
import DuelPage from './pages/Duel.tsx'
import ProfilePage from './pages/Profile.tsx'
import SeasonPage from './pages/Season.tsx'
import Setup from './pages/Setup.tsx'

function Shell() {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="center muted">Loading…</div>
  if (!session) return <Login />

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">🍳 FoodWars</Link>
        <nav>
          <NavLink to="/" end>Leagues</NavLink>
          <NavLink to="/season">In season</NavLink>
          <NavLink to="/profile">
            {getCountry(profile?.country)?.flag} {profile?.display_name ?? 'Profile'}
          </NavLink>
          <button className="link" onClick={() => supabase.auth.signOut()}>Log out</button>
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/league/:id" element={<LeaguePage />} />
          <Route path="/duel/:id" element={<DuelPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/season" element={<SeasonPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  if (!isConfigured) return <Setup />
  return (
    <AuthProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AuthProvider>
  )
}
