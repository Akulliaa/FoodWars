import Logo from '../components/Logo.tsx'
import LangToggle from '../components/LangToggle.tsx'
import { useI18n } from '../i18n/index.tsx'

export default function Setup() {
  const { t } = useI18n()
  return (
    <main className="container narrow">
      <div className="hero">
        <Logo big />
        <div style={{ marginTop: '1rem' }}><LangToggle /></div>
      </div>
      <div className="card stack">
        <h2>{t.setup.title}</h2>
        <p>{t.setup.body}</p>
        <p className="muted">{t.setup.readme}</p>
      </div>
    </main>
  )
}
