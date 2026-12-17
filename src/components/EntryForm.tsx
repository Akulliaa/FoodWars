import { useState, type FormEvent } from 'react'
import { supabase, errMsg, photoUrl, PHOTO_BUCKET } from '../lib/supabase.ts'
import { useAuth } from '../lib/auth.tsx'
import { compressImage } from '../lib/image.ts'
import { money } from '../lib/format.ts'
import type { Duel, Entry } from '../lib/types.ts'

interface Props {
  duel: Duel
  currency: string
  /** existing entry to edit, if any */
  entry: Entry | null
  /** whose entry this is (admins can fill in for someone else) */
  ownerId: string
  onSaved: () => void
  onCancel?: () => void
}

export default function EntryForm({ duel, currency, entry, ownerId, onSaved, onCancel }: Props) {
  const { session } = useAuth()
  const me = session!.user.id
  const [title, setTitle] = useState(entry?.title ?? '')
  const [ingredients, setIngredients] = useState(entry?.ingredients ?? '')
  const [steps, setSteps] = useState(entry?.steps ?? '')
  const [cost, setCost] = useState(entry?.cost != null ? String(entry.cost) : '')
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [photoPath, setPhotoPath] = useState(entry?.photo_path ?? null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const overBudget = cost !== '' && Number(cost) > Number(duel.budget)

  async function uploadPhoto(file: File) {
    setBusy(true)
    setError('')
    setStatus('Compressing photo…')
    try {
      const blob = await compressImage(file)
      const path = `${me}/${duel.id}-${crypto.randomUUID()}.jpg`
      setStatus('Uploading…')
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
      if (error) throw error
      // best effort cleanup of the previous photo (only possible if it's in our own folder)
      if (photoPath?.startsWith(`${me}/`)) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath])
      setPhotoPath(path)
      setStatus('Photo ready — don\'t forget to save.')
    } catch (e) {
      setError(errMsg(e))
      setStatus('')
    } finally {
      setBusy(false)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const row = {
      duel_id: duel.id,
      user_id: ownerId,
      title: title.trim(),
      ingredients,
      steps,
      cost: cost === '' ? null : Number(cost),
      notes,
      photo_path: photoPath,
    }
    const { error } = entry
      ? await supabase.from('entries').update(row).eq('id', entry.id)
      : await supabase.from('entries').insert(row)
    setBusy(false)
    if (error) return setError(errMsg(error))
    setStatus('Saved ✅')
    onSaved()
  }

  async function remove() {
    if (!entry || !confirm('Delete this recipe?')) return
    const { error } = await supabase.from('entries').delete().eq('id', entry.id)
    if (error) return setError(errMsg(error))
    if (photoPath?.startsWith(`${me}/`)) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath])
    onSaved()
  }

  const preview = photoUrl(photoPath)

  return (
    <form className="card stack entry-form" onSubmit={save}>
      <label>
        Dish name
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`My ${duel.ingredient_name.toLowerCase()} masterpiece`} maxLength={120} required />
      </label>
      <label>
        Ingredients (one per line, with prices if you like)
        <textarea rows={5} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'500 g ' + duel.ingredient_name.toLowerCase() + ' — 2.50\n1 onion — 0.30'} />
      </label>
      <label>
        Steps
        <textarea rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={'1. …\n2. …'} />
      </label>
      <label>
        Total cost ({currency}) — budget {money(duel.budget, currency)}
        <input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
      </label>
      {overBudget && <p className="warn">⚠️ Over budget! Over-budget dishes are ranked after all in-budget dishes.</p>}
      <label>
        Chef's notes (what went well, what you'd change next time…)
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="photo-field">
        {preview ? <img src={preview} alt="dish" className="photo" /> : <div className="photo placeholder">📷 No photo yet</div>}
        <label className="button">
          {preview ? 'Replace photo' : 'Add a photo of the plate'}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
        </label>
      </div>
      {status && <p className="info">{status}</p>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="primary" disabled={busy}>{entry ? 'Save changes' : 'Submit my recipe'}</button>
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
        {entry && <button type="button" className="danger" onClick={remove}>Delete</button>}
      </div>
    </form>
  )
}
