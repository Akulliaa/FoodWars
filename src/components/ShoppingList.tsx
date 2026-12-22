import { useState, type FormEvent } from 'react'
import { errMsg } from '../lib/supabase.ts'
import { deleteNote, saveNote, type WriteResult } from '../lib/api.ts'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import { money } from '../lib/format.ts'
import { dishCost, totalSpent } from '../lib/notebook.ts'
import type { Duel, Purchase } from '../lib/types.ts'

interface Props {
  duel: Duel
  currency: string
  /** my purchases */
  items: Purchase[]
  /** localized ingredient of the duel, used as an example */
  ingredientName: string
  onChanged: () => Promise<void>
}

export default function ShoppingList({ duel, currency, items, ingredientName, onChanged }: Props) {
  const { session } = useAuth()
  const { t } = useI18n()
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [inDish, setInDish] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const cost = dishCost(items)
  const spent = totalSpent(items)

  function fill(p: Purchase | null) {
    setEditing(p?.id ?? null)
    setName(p?.name ?? '')
    setQuantity(p?.quantity ?? '')
    setPrice(p ? String(p.price) : '')
    setInDish(p?.in_dish ?? true)
  }

  async function run(action: () => Promise<WriteResult>, done?: () => void) {
    setBusy(true)
    setError('')
    try {
      if ((await action()) === 'locked') setError(t.notebook.locked)
      else {
        done?.()
        await onChanged()
      }
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  function save(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const row = { duel_id: duel.id, user_id: session!.user.id, name: name.trim(), quantity: quantity.trim(), price: Number(price), in_dish: inDish }
    void run(() => saveNote('purchases', editing, row), () => fill(null))
  }

  return (
    <section className="card stack">
      <h3>🛒 {t.notebook.shopping}</h3>
      {items.length === 0 ? (
        <p className="muted small">{t.notebook.shoppingEmpty}</p>
      ) : (
        <ul className="shopping">
          {items.map((p) => (
            <li key={p.id} className={editing === p.id ? 'editing' : ''}>
              <input
                type="checkbox"
                checked={p.in_dish}
                disabled={busy}
                title={t.notebook.inDish}
                aria-label={`${t.notebook.inDish}: ${p.name}`}
                onChange={() => run(() => saveNote('purchases', p.id, { in_dish: !p.in_dish }), () => editing === p.id && setInDish(!p.in_dish))}
              />
              <span className="grow">
                {p.name} {p.quantity && <span className="muted small">{p.quantity}</span>}
                {!p.in_dish && <span className="muted small"> · {t.notebook.testOnly}</span>}
              </span>
              <span className="coin">{money(p.price, currency)}</span>
              <button type="button" className="link" disabled={busy} title={t.common.edit} aria-label={`${t.common.edit}: ${p.name}`} onClick={() => fill(p)}>✏️</button>
              <button
                type="button"
                className="link danger"
                disabled={busy}
                title={t.common.delete}
                aria-label={`${t.common.delete}: ${p.name}`}
                onClick={() => run(() => deleteNote('purchases', p.id), () => editing === p.id && fill(null))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <>
          <div className="totals">
            <div className="stat">
              <span className="label">{t.notebook.dishCost}</span>
              <span className={`value ${cost > Number(duel.budget) ? 'over' : 'coin'}`}>
                {money(cost, currency)} <span className="muted small">/ {money(duel.budget, currency)}</span>
              </span>
            </div>
            <div className="stat">
              <span className="label">{t.notebook.totalSpent}</span>
              <span className="value">{money(spent, currency)}</span>
            </div>
          </div>
          {cost > Number(duel.budget) && <p className="warn small">⚠️ {t.entry.overBudgetWarn}</p>}
        </>
      )}
      <form className="stack note-form" onSubmit={save}>
        <label>
          {t.notebook.item}
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={ingredientName} maxLength={80} required />
        </label>
        <div className="pair">
          <label>
            {t.notebook.quantity}
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="500 g" maxLength={40} />
          </label>
          <label>
            {t.notebook.price(currency)}
            <input type="number" inputMode="decimal" min="0" max="999999" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </label>
        </div>
        <label className="chip" title={t.notebook.inDishHelp}>
          <input type="checkbox" checked={inDish} onChange={(e) => setInDish(e.target.checked)} /> {t.notebook.inDish}
        </label>
        <p className="muted small">{t.notebook.inDishHelp}</p>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy}>{editing ? t.common.save : `+ ${t.notebook.add}`}</button>
          {editing && <button type="button" onClick={() => fill(null)}>{t.common.cancel}</button>}
        </div>
      </form>
    </section>
  )
}
