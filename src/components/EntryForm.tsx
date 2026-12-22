import { useState, type FormEvent } from 'react'
import { supabase, errMsg, photoUrl, PHOTO_BUCKET } from '../lib/supabase.ts'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import { compressImage } from '../lib/image.ts'
import { money } from '../lib/format.ts'
import { dishCost, mergeIngredients } from '../lib/notebook.ts'
import type { Duel, Entry, Purchase } from '../lib/types.ts'

interface Props {
  duel: Duel
  /** localized ingredient name */
  ingredientName: string
  currency: string
  /** existing entry to edit, if any */
  entry: Entry | null
  /** whose entry this is (admins can fill in for someone else) */
  ownerId: string
  /** the owner's shopping list, to fill in the ingredients and the cost */
  purchases?: Purchase[]
  onSaved: () => void
  onCancel?: () => void
}

export default function EntryForm({ duel, ingredientName, currency, entry, ownerId, purchases = [], onSaved, onCancel }: Props) {
  const { session } = useAuth()
  const { t } = useI18n()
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

  const hasDishItems = purchases.some((p) => p.in_dish)
  const overBudget = cost !== '' && Number(cost) > Number(duel.budget)

  async function uploadPhoto(file: File) {
    setBusy(true)
    setError('')
    setStatus(t.entry.compressing)
    try {
      const blob = await compressImage(file)
      const path = `${me}/${duel.id}-${crypto.randomUUID()}.jpg`
      setStatus(t.entry.uploading)
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
      if (error) throw error
      // best effort cleanup of the previous photo (only possible if it's in our own folder)
      if (photoPath?.startsWith(`${me}/`)) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath])
      setPhotoPath(path)
      setStatus(t.entry.photoReady)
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
    setStatus(t.entry.saved)
    onSaved()
  }

  async function remove() {
    if (!entry || !confirm(t.entry.confirmDelete)) return
    const { error } = await supabase.from('entries').delete().eq('id', entry.id)
    if (error) return setError(errMsg(error))
    if (photoPath?.startsWith(`${me}/`)) await supabase.storage.from(PHOTO_BUCKET).remove([photoPath])
    onSaved()
  }

  const preview = photoUrl(photoPath)

  return (
    <form className="card stack entry-form" onSubmit={save}>
      <label>
        {t.entry.dishName}
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.entry.dishPlaceholder(ingredientName)} maxLength={120} required />
      </label>
      <label>
        {t.entry.ingredients}
        <textarea rows={5} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={t.entry.ingredientsPlaceholder(ingredientName)} />
      </label>
      {hasDishItems && (
        <button type="button" className="link fill" onClick={() => setIngredients(mergeIngredients(ingredients, purchases, (n) => money(n, currency)))}>
          🛒 {t.notebook.importIngredients}
        </button>
      )}
      <label>
        {t.entry.steps}
        <textarea rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={'1. …\n2. …'} />
      </label>
      <label>
        {t.entry.cost(currency, money(duel.budget, currency))}
        <input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
      </label>
      {hasDishItems && (
        <button type="button" className="link fill" onClick={() => setCost(String(dishCost(purchases)))}>
          🛒 {t.notebook.useDishCost(money(dishCost(purchases), currency))}
        </button>
      )}
      {overBudget && <p className="warn">⚠️ {t.entry.overBudgetWarn}</p>}
      <label>
        {t.entry.notes}
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="photo-field">
        {preview ? <img src={preview} alt="dish" className="photo" /> : <div className="photo placeholder">📷 {t.duel.noPhoto}</div>}
        <label className="button">
          📷 {preview ? t.entry.replacePhoto : t.entry.addPhoto}
          <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
        </label>
      </div>
      {status && <p className="info">{status}</p>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="primary" disabled={busy}>{entry ? t.entry.saveChanges : t.entry.submit}</button>
        {onCancel && <button type="button" onClick={onCancel}>{t.common.cancel}</button>}
        {entry && <button type="button" className="danger" onClick={remove}>{t.common.delete}</button>}
      </div>
    </form>
  )
}
