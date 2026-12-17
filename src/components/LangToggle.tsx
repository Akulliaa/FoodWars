import { useI18n, type Lang } from '../i18n/index.tsx'

export default function LangToggle() {
  const { lang, setLang } = useI18n()
  return (
    <span className="lang-toggle" role="group" aria-label="Language / Langue">
      {(['fr', 'en'] as Lang[]).map((l) => (
        <button key={l} type="button" className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </span>
  )
}
