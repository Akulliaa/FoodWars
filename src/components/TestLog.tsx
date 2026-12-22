import { useState, type FormEvent } from 'react'
import { errMsg } from '../lib/supabase.ts'
import { deleteNote, saveNote, type WriteResult } from '../lib/api.ts'
import { useAuth } from '../lib/auth.tsx'
import { useI18n } from '../i18n/index.tsx'
import type { Duel, RecipeTest } from '../lib/types.ts'
import { TestItem } from './NotebookDetails.tsx'

export default function TestLog({ duel, tests, onChanged }: { duel: Duel; tests: RecipeTest[]; onChanged: () => Promise<void> }) {
  const { session } = useAuth()
  const { t } = useI18n()
  const [editing, setEditing] = useState<string | null>(null) // test id or "new"
  const [title, setTitle] = useState('')
  const [recipe, setRecipe] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function open(x: RecipeTest | 'new' | null) {
    const from = x === 'new' ? null : x
    setEditing(x === 'new' ? 'new' : (x?.id ?? null))
    setTitle(from?.title ?? '')
    setRecipe(from?.recipe ?? '')
    setNotes(from?.notes ?? '')
    setError('')
  }

  async function run(action: () => Promise<WriteResult>, done: () => void) {
    setBusy(true)
    setError('')
    try {
      if ((await action()) === 'locked') setError(t.notebook.locked)
      else {
        done()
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
    if (!title.trim()) return
    const row = { duel_id: duel.id, user_id: session!.user.id, title: title.trim(), recipe, notes }
    void run(() => saveNote('recipe_tests', editing === 'new' ? null : editing, row), () => open(null))
  }

  function remove(x: RecipeTest) {
    if (!confirm(t.notebook.confirmDeleteTest)) return
    void run(() => deleteNote('recipe_tests', x.id), () => {})
  }

  const form = (
    <form className="stack note-form" onSubmit={save}>
      <label>
        {t.notebook.testTitle}
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.notebook.testTitlePlaceholder} maxLength={120} required autoFocus />
      </label>
      <label>
        {t.notebook.testRecipe}
        <textarea rows={6} value={recipe} onChange={(e) => setRecipe(e.target.value)} />
      </label>
      <label>
        {t.notebook.testNotes}
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="row">
        <button className="primary" disabled={busy}>{t.notebook.saveTest}</button>
        <button type="button" onClick={() => open(null)}>{t.common.cancel}</button>
      </div>
    </form>
  )

  return (
    <section className="card stack">
      <h3>🧪 {t.notebook.tests}</h3>
      {tests.length === 0 && editing === null && <p className="muted small">{t.notebook.testsEmpty}</p>}
      {tests.map((x) =>
        editing === x.id ? (
          <div key={x.id}>{form}</div>
        ) : (
          <TestItem key={x.id} test={x}>
            {editing === null && (
              <div className="row">
                <button type="button" className="link small" disabled={busy} onClick={() => open(x)}>✏️ {t.common.edit}</button>
                <button type="button" className="link small danger" disabled={busy} onClick={() => remove(x)}>{t.common.delete}</button>
              </div>
            )}
          </TestItem>
        ),
      )}
      {editing === 'new' && form}
      {error && <p className="error">{error}</p>}
      {editing === null && (
        <div>
          <button type="button" onClick={() => open('new')}>+ {t.notebook.addTest}</button>
        </div>
      )}
    </section>
  )
}
