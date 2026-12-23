import { useState, type FormEvent } from 'react'
import { deleteNote, saveNote } from '../lib/api.ts'
import { useAuth } from '../lib/auth.tsx'
import { useNoteAction } from '../lib/useNoteAction.ts'
import { useI18n } from '../i18n/index.tsx'
import type { Duel, Idea } from '../lib/types.ts'
import ScoreInput from './ScoreInput.tsx'

export default function IdeaList({ duel, ideas, onChanged }: { duel: Duel; ideas: Idea[]; onChanged: () => Promise<void> }) {
  const { session } = useAuth()
  const { t } = useI18n()
  const { busy, error, run } = useNoteAction(onChanged)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')

  function open(x: Idea) {
    setEditing(x.id)
    setTitle(x.title)
    setScore(x.score)
    setFeedback(x.feedback)
  }

  function add(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    void run(() => saveNote('ideas', null, { duel_id: duel.id, user_id: session!.user.id, title: draft.trim() }), () => setDraft(''))
  }

  function save(e: FormEvent, x: Idea) {
    e.preventDefault()
    if (!title.trim()) return
    // a marked idea has been tried
    const row = { title: title.trim(), score, feedback, done: x.done || score !== null }
    void run(() => saveNote('ideas', x.id, row), () => setEditing(null))
  }

  function toggle(x: Idea) {
    // just tried it → invite to mark it right away (unless another idea is being edited)
    void run(() => saveNote('ideas', x.id, { done: !x.done }), () => !x.done && editing === null && open(x))
  }

  return (
    <section className="card stack">
      <h3>💡 {t.notebook.ideas}</h3>
      {ideas.length === 0 && <p className="muted small">{t.notebook.ideasEmpty}</p>}
      {ideas.length > 0 && (
        <ul className="shopping">
          {ideas.map((x) => (
            <li key={x.id} className={`idea ${editing === x.id ? 'editing' : ''}`}>
              <input type="checkbox" checked={x.done} disabled={busy} title={t.notebook.tried} aria-label={`${t.notebook.tried}: ${x.title}`} onChange={() => toggle(x)} />
              <span className="grow">{x.title}</span>
              {x.score !== null && <span className="coin">{x.score}/10</span>}
              <button type="button" className="link" disabled={busy} title={t.notebook.rateIdea} aria-label={`${t.notebook.rateIdea}: ${x.title}`} onClick={() => open(x)}>✏️</button>
              <button
                type="button"
                className="link danger"
                disabled={busy}
                title={t.common.delete}
                aria-label={`${t.common.delete}: ${x.title}`}
                onClick={() => (x.feedback || x.score !== null ? confirm(t.notebook.confirmDeleteIdea) : true) && run(() => deleteNote('ideas', x.id), () => editing === x.id && setEditing(null))}
              >
                ✕
              </button>
              {editing === x.id ? (
                <form className="stack idea-more" onSubmit={(e) => save(e, x)}>
                  <label>
                    {t.notebook.idea}
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
                  </label>
                  {/* clicking the current mark again removes it */}
                  <ScoreInput label={t.notebook.ideaScore} value={score ?? 0} onChange={(n) => setScore(n === score ? null : n)} />
                  <label>
                    {t.notebook.ideaFeedback}
                    <textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                  </label>
                  <div className="row">
                    <button className="primary" disabled={busy}>{t.common.save}</button>
                    <button type="button" onClick={() => setEditing(null)}>{t.common.cancel}</button>
                  </div>
                </form>
              ) : (
                x.feedback && <blockquote className="prewrap small idea-more">{x.feedback}</blockquote>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="error">{error}</p>}
      <form className="stack note-form" onSubmit={add}>
        <label>
          {t.notebook.newIdea}
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t.notebook.ideaPlaceholder} maxLength={200} required />
        </label>
        <div className="row">
          <button className="primary" disabled={busy}>+ {t.notebook.addIdea}</button>
        </div>
      </form>
    </section>
  )
}
