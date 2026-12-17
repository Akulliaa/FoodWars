import { useState, type FormEvent } from 'react'
import { supabase, errMsg } from '../lib/supabase.ts'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import type { Rating } from '../lib/types.ts'
import ScoreInput from './ScoreInput.tsx'

export default function RatingForm({ entryId, existing, onSaved }: { entryId: string; existing: Rating | undefined; onSaved: () => void }) {
  const { session } = useAuth()
  const { t } = useI18n()
  const [taste, setTaste] = useState(existing?.taste ?? 0)
  const [presentation, setPresentation] = useState(existing?.presentation ?? 0)
  const [creativity, setCreativity] = useState(existing?.creativity ?? 0)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const complete = taste > 0 && presentation > 0 && creativity > 0

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!complete) return setError(t.rating.giveAll)
    setBusy(true)
    setError('')
    const { error } = await supabase
      .from('ratings')
      .upsert(
        { entry_id: entryId, rater_id: session!.user.id, taste, presentation, creativity, comment },
        { onConflict: 'entry_id,rater_id' },
      )
    setBusy(false)
    if (error) return setError(errMsg(error))
    setSaved(true)
    onSaved()
  }

  return (
    <form className="rating-form stack" onSubmit={save}>
      <ScoreInput label={`😋 ${t.rating.taste}`} value={taste} onChange={(n) => { setTaste(n); setSaved(false) }} />
      <ScoreInput label={`🎨 ${t.rating.presentation}`} value={presentation} onChange={(n) => { setPresentation(n); setSaved(false) }} />
      <ScoreInput label={`💡 ${t.rating.creativity}`} value={creativity} onChange={(n) => { setCreativity(n); setSaved(false) }} />
      <textarea rows={2} placeholder={t.rating.comment} value={comment} onChange={(e) => { setComment(e.target.value); setSaved(false) }} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy || !complete}>
        {saved ? `✅ ${t.rating.saved}` : existing ? t.rating.update : t.rating.submit}
      </button>
    </form>
  )
}
