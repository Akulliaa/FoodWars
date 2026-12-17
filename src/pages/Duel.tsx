import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg, photoUrl } from '../lib/supabase.ts'
import { fetchDuel, fetchEntries, fetchLeague, fetchRatings } from '../lib/api.ts'
import { scoreEntries, type EntryScore } from '../lib/scoring.ts'
import { dateTime, money, score, timeLeft } from '../lib/format.ts'
import { getProduce, CATEGORY_LABEL } from '../data/produce.ts'
import { getCountry } from '../data/countries.ts'
import type { Duel, DuelStatus, Entry, League, Member, Profile, Rating } from '../lib/types.ts'
import StatusBadge from '../components/StatusBadge.tsx'
import EntryForm from '../components/EntryForm.tsx'
import RatingForm from '../components/RatingForm.tsx'

interface Data {
  duel: Duel
  league: League
  members: Member[]
  profiles: Map<string, Profile>
  entries: Entry[]
  ratings: Rating[]
  submitters: string[]
}

export default function DuelPage() {
  const { id } = useParams()
  const { session } = useAuth()
  const nav = useNavigate()
  const me = session!.user.id
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null) // entry id or "new:<userId>"

  const load = useCallback(async () => {
    try {
      const duel = await fetchDuel(id!)
      const [{ league, members, profiles }, entries, sub] = await Promise.all([
        fetchLeague(duel.league_id),
        fetchEntries([duel.id]),
        supabase.rpc('duel_submitters', { p_duel: duel.id }),
      ])
      const ratings = await fetchRatings(entries.map((e) => e.id))
      setData({ duel, league, members, profiles, entries, ratings, submitters: (sub.data as string[] | null) ?? [] })
    } catch (e) {
      setError(errMsg(e))
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (error) return <p className="error">{error}</p>
  if (!data) return <p className="muted">Loading…</p>

  const { duel, league, members, profiles, entries, ratings, submitters } = data
  const isAdmin = members.some((m) => m.user_id === me && m.role === 'admin')
  const produce = getProduce(duel.ingredient_id)
  const name = (uid: string) => profiles.get(uid)?.display_name ?? 'Unknown chef'
  const myEntry = entries.find((e) => e.user_id === me) ?? null
  const scores = new Map<string, EntryScore>(scoreEntries(entries, ratings, duel.budget).map((s) => [s.entryId, s]))
  const reload = () => {
    setEditing(null)
    void load()
  }

  async function setStatus(status: DuelStatus) {
    const { error } = await supabase.from('duels').update({ status }).eq('id', duel.id)
    if (error) return setError(errMsg(error))
    void load()
  }

  async function deleteDuel() {
    if (!confirm('Delete this duel and all its recipes and marks?')) return
    const { error } = await supabase.from('duels').delete().eq('id', duel.id)
    if (error) return setError(errMsg(error))
    nav(`/league/${league.id}`)
  }

  const othersToRate = entries.filter((e) => e.user_id !== me)
  const myRatingCount = ratings.filter((r) => r.rater_id === me).length
  const ordered =
    duel.status === 'closed' ? [...entries].sort((a, b) => (scores.get(a.id)?.rank ?? 999) - (scores.get(b.id)?.rank ?? 999)) : entries
  const missing = members.filter((m) => !submitters.includes(m.user_id))

  return (
    <div>
      <Link to={`/league/${league.id}`} className="muted small">← {league.name}</Link>

      <div className="duel-hero card">
        <span className="emoji huge">{produce?.emoji ?? '🍽️'}</span>
        <div className="grow">
          <p className="muted small">This week's ingredient {produce && `· ${CATEGORY_LABEL[produce.category]}`}</p>
          <h1>{duel.ingredient_name}</h1>
          <StatusBadge status={duel.status} />
          <p>
            💰 Budget <strong>{money(duel.budget, league.currency)}</strong> · ⏰ Cook by <strong>{dateTime(duel.cook_deadline)}</strong>
            {duel.status === 'open' && <span className="muted"> ({timeLeft(duel.cook_deadline)})</span>}
          </p>
          <p className="muted small">
            In season for {duel.countries.map((c) => getCountry(c)?.flag ?? c).join(' ')} · drawn among {duel.pool_size} ingredients
          </p>
        </div>
      </div>

      {isAdmin && (
        <div className="admin-bar">
          <span className="muted small">👑 Admin:</span>
          {duel.status !== 'open' && <button onClick={() => setStatus('open')}>↩ Reopen cooking</button>}
          {duel.status !== 'judging' && <button onClick={() => setStatus('judging')}>⚖️ Start judging</button>}
          {duel.status !== 'closed' && <button className="primary" onClick={() => setStatus('closed')}>🏁 Close & reveal results</button>}
          <button className="danger" onClick={deleteDuel}>Delete duel</button>
        </div>
      )}

      {duel.status === 'open' && (
        <section>
          <h2>Your recipe</h2>
          <p className="muted small">
            Other chefs' recipes stay hidden until judging starts (admins too). Cook your plate before the deadline, then add a photo here.
          </p>
          <p className="small">
            📝 Submitted: {submitters.length}/{members.length}
            {missing.length > 0 && <span className="muted"> — waiting for {missing.map((m) => name(m.user_id)).join(', ')}</span>}
          </p>
          {myEntry && editing !== myEntry.id ? (
            <EntryCard entry={myEntry} currency={league.currency} budget={duel.budget} author="You" onEdit={() => setEditing(myEntry.id)} />
          ) : (
            <EntryForm duel={duel} currency={league.currency} entry={myEntry} ownerId={me} onSaved={reload} onCancel={myEntry ? () => setEditing(null) : undefined} />
          )}
        </section>
      )}

      {duel.status === 'judging' && (
        <p className="info">
          ⚖️ Taste and mark every plate (except yours!). You've marked {myRatingCount}/{othersToRate.length}. Marks stay secret until the duel is closed.
        </p>
      )}

      {duel.status === 'closed' && entries.length > 0 && <Podium entries={ordered} scores={scores} name={name} />}

      {duel.status !== 'open' && (
        <section>
          <h2>{duel.status === 'closed' ? 'Results' : 'Plates'}</h2>
          {entries.length === 0 && <p className="muted">No recipe submitted.</p>}
          <div className="entries">
            {ordered
              .map((e) =>
                editing === e.id ? (
                  <EntryForm key={e.id} duel={duel} currency={league.currency} entry={e} ownerId={e.user_id} onSaved={reload} onCancel={() => setEditing(null)} />
                ) : (
                  <EntryCard
                    key={e.id}
                    entry={e}
                    currency={league.currency}
                    budget={duel.budget}
                    author={name(e.user_id)}
                    score={duel.status === 'closed' ? scores.get(e.id) : undefined}
                    onEdit={isAdmin ? () => setEditing(e.id) : undefined}
                  >
                    {duel.status === 'judging' && e.user_id !== me && (
                      <RatingForm entryId={e.id} existing={ratings.find((r) => r.entry_id === e.id && r.rater_id === me)} onSaved={() => void load()} />
                    )}
                    {duel.status === 'closed' && <Comments ratings={ratings.filter((r) => r.entry_id === e.id)} name={name} />}
                  </EntryCard>
                ),
              )}
          </div>
          {isAdmin && missing.length > 0 && (
            <div className="muted small">
              Missing recipes: {missing.map((m) => name(m.user_id)).join(', ')}.{' '}
              {missing.map((m) =>
                editing === `new:${m.user_id}` ? (
                  <EntryForm key={m.user_id} duel={duel} currency={league.currency} entry={null} ownerId={m.user_id} onSaved={reload} onCancel={() => setEditing(null)} />
                ) : (
                  <button key={m.user_id} className="link small" onClick={() => setEditing(`new:${m.user_id}`)}>
                    + add for {name(m.user_id)}
                  </button>
                ),
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function EntryCard({
  entry,
  currency,
  budget,
  author,
  score: s,
  onEdit,
  children,
}: {
  entry: Entry
  currency: string
  budget: number
  author: string
  score?: EntryScore
  onEdit?: () => void
  children?: React.ReactNode
}) {
  const url = photoUrl(entry.photo_path)
  const over = entry.cost != null && Number(entry.cost) > Number(budget)
  return (
    <article className="card entry">
      {url ? (
        <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={entry.title} className="photo" loading="lazy" /></a>
      ) : (
        <div className="photo placeholder">📷 No photo yet</div>
      )}
      <div className="entry-body stack">
        <div className="row space">
          <div>
            <h3>{s?.rank === 1 && '🏆 '}{entry.title}</h3>
            <p className="muted small">by {author}</p>
          </div>
          {s && (
            <div className="score-box" title={`${s.votes} vote(s)`}>
              <strong>{score(s.score)}</strong>
              <span className="small muted">/10</span>
            </div>
          )}
        </div>
        <p>
          💰 {money(entry.cost, currency)} {over && <span className="warn">over budget</span>}
        </p>
        {s && s.votes > 0 && (
          <p className="small">
            😋 {score(s.taste)} · 🎨 {score(s.presentation)} · 💡 {score(s.creativity)} <span className="muted">({s.votes} vote{s.votes > 1 ? 's' : ''})</span>
          </p>
        )}
        {entry.ingredients && (
          <details>
            <summary>Ingredients</summary>
            <pre className="prewrap">{entry.ingredients}</pre>
          </details>
        )}
        {entry.steps && (
          <details>
            <summary>Recipe</summary>
            <pre className="prewrap">{entry.steps}</pre>
          </details>
        )}
        {entry.notes && <blockquote className="prewrap">{entry.notes}</blockquote>}
        {onEdit && <button className="link small" onClick={onEdit}>✏️ Edit</button>}
        {children}
      </div>
    </article>
  )
}

function Podium({ entries, scores, name }: { entries: Entry[]; scores: Map<string, EntryScore>; name: (uid: string) => string }) {
  const top = entries.filter((e) => (scores.get(e.id)?.rank ?? 99) <= 3).slice(0, 3)
  if (top.length === 0) return null
  const medal = ['🥇', '🥈', '🥉']
  return (
    <div className="podium">
      {top.map((e) => {
        const s = scores.get(e.id)!
        return (
          <div key={e.id} className={`podium-step rank-${s.rank}`}>
            <span className="emoji big">{medal[(s.rank ?? 1) - 1]}</span>
            <strong>{name(e.user_id)}</strong>
            <span className="small">{e.title}</span>
            <span className="muted small">{score(s.score)}/10</span>
          </div>
        )
      })}
    </div>
  )
}

function Comments({ ratings, name }: { ratings: Rating[]; name: (uid: string) => string }) {
  const withText = ratings.filter((r) => r.comment.trim())
  if (withText.length === 0) return null
  return (
    <div className="comments">
      <strong className="small">Judges' remarks</strong>
      {withText.map((r) => (
        <p key={r.id} className="small">
          <strong>{name(r.rater_id)}</strong> ({((r.taste + r.presentation + r.creativity) / 3).toFixed(1)}): {r.comment}
        </p>
      ))}
    </div>
  )
}
