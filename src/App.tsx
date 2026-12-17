import { HashRouter, Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth.tsx'
import { isConfigured, supabase } from './lib/supabase.ts'
import { I18nProvider, useI18n } from './i18n/index.tsx'
import { getCountry } from './data/countries.ts'
import Logo from './components/Logo.tsx'
import LangToggle from './components/LangToggle.tsx'
import Login from './pages/Login.tsx'
import Home from './pages/Home.tsx'
import LeaguePage from './pages/League.tsx'
import DuelPage from './pages/Duel.tsx'
import ProfilePage from './pages/Profile.tsx'
import SeasonPage from './pages/Season.tsx'
import Setup from './pages/Setup.tsx'

function Shell() {
  const { session, profile, loading } = useAuth()
  const { t } = useI18n()
  if (loading) return <div className="center muted">{t.common.loading}</div>
  if (!session) return <Login />

  return (
    <>
      <header className="topbar">
        <Link to="/"><Logo /></Link>
        <nav>
          <NavLink to="/" end>{t.nav.leagues}</NavLink>
          <NavLink to="/season">{t.nav.season}</NavLink>
          <NavLink to="/profile">
            {getCountry(profile?.country)?.flag} {profile?.display_name ?? t.nav.profile}
          </NavLink>
          <LangToggle />
          <button className="link" onClick={() => supabase.auth.signOut()}>{t.nav.logout}</button>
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
      <footer className="site">FoodWars · {t.brandTagline}</footer>
    </>
  )
}

export default function App() {
  return (
    <I18nProvider>
      {isConfigured ? (
        <AuthProvider>
          <HashRouter>
            <Shell />
          </HashRouter>
        </AuthProvider>
      ) : (
        <Setup />
      )}
    </I18nProvider>
  )
}
