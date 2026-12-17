import { useEffect, useState } from 'react'
import { remaining } from '../lib/format.ts'
import { useI18n } from '../i18n/index.tsx'

export default function Countdown({ to }: { to: string }) {
  const { t } = useI18n()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const r = remaining(to, now)
  if (!r) return <span className="timeup">{t.duel.deadlinePassed}</span>
  const units = (['d', 'h', 'm', 's'] as const).filter((u) => u !== 'd' || r.d > 0)
  return (
    <span className="countdown" role="timer">
      {units.map((u) => (
        <span key={u} className="unit">
          <span className="num">{String(r[u]).padStart(2, '0')}</span>
          <span className="lbl">{t.duel.units[u]}</span>
        </span>
      ))}
    </span>
  )
}
