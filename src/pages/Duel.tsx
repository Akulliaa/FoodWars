import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg, photoUrl } from '../lib/supabase.ts'
import { fetchDuel, fetchEntries, fetchLeague, fetchNotebook, fetchRatings, type Notebook } from '../lib/api.ts'
import { scoreEntries, type EntryScore } from '../lib/scoring.ts'
import { dateTime, money, score } from '../lib/format.ts'
import { useI18n } from '../i18n/index.tsx'
import { getProduce, produceName } from '../data/produce.ts'
import { getCountry } from '../data/countries.ts'
import type { Duel, DuelStatus, Entry, League, Member, Profile, Rating } from '../lib/types.ts'
import StatusBadge from '../components/StatusBadge.tsx'
import EntryForm from '../components/EntryForm.tsx'
import IdeaList from '../components/IdeaList.tsx'
import ShoppingList from '../components/ShoppingList.tsx'
import TestLog from '../components/TestLog.tsx'
import RatingForm from '../components/RatingForm.tsx'
import IngredientIcon from '../components/IngredientIcon.tsx'
import NotebookDetails from '../components/NotebookDetails.tsx'
import ChefAvatar from '../components/ChefAvatar.tsx'
import Countdown from '../components/Countdown.tsx'

interface Data {
  duel: Duel
  league: League
  members: Member[]
  profiles: Map<string, Profile>
  entries: Entry[]
  ratings: Rating[]
  submitters: string[]
  /** null = tables missing, schema.sql must be run again */
  notebook: Notebook | null
}

export default function DuelPage() {
  const { id } = useParams()
  const { session } = useAuth()
  const { t, lang } = useI18n()
  const nav = useNavigate()
  const me = session!.user.id
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null) // entry id or "new:<userId>"

  const load = useCallback(async () => {
    try {
      const duel = await fetchDuel(id!)
      const [{ league, members, profiles }, entries, sub, notebook] = await Promise.all([
        fetchLeague(duel.league_id),
        fetchEntries([duel.id]),
        supabase.rpc('duel_submitters', { p_duel: duel.id }),
        fetchNotebook(duel.id),
      ])
      const ratings = await fetchRatings(entries.map((e) => e.id))
      setData({ duel, league, members, profiles, entries, ratings, submitters: (sub.data as string[] | null) ?? [], notebook })
    } catch (e) {
      setError(errMsg(e))
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (error) return <p className="error">{error}</p>
  if (!data) return <p className="muted">{t.common.loading}</p>

  const { duel, league, members, profiles, entries, ratings, submitters, notebook } = data
  const isAdmin = members.some((m) => m.user_id === me && m.role === 'admin')
  const produce = getProduce(duel.ingredient_id)
  const ingredientName = produce ? produceName(produce, lang) : duel.ingredient_name
  const name = (uid: string) => profiles.get(uid)?.display_name ?? t.common.unknownChef
  const myEntry = entries.find((e) => e.user_id === me) ?? null
  const scores = new Map<string, EntryScore>(scoreEntries(entries, ratings, duel.budget).map((s) => [s.entryId, s]))
  const reload = () => {
    setEditing(null)
    void load()
  }

  const refreshNotebook = async () => {
    const notebook = await fetchNotebook(duel.id)
    setData((d) => d && { ...d, notebook })
  }
  const notesOf = (uid: string): Notebook => ({
    purchases: notebook?.purchases.filter((p) => p.user_id === uid) ?? [],
    tests: notebook?.tests.filter((x) => x.user_id === uid) ?? [],
    ideas: notebook?.ideas?.filter((x) => x.user_id === uid) ?? null,
  })
  const mine = notesOf(me)

  async function setStatus(status: DuelStatus) {
    const { error } = await supabase.from('duels').update({ status }).eq('id', duel.id)
    if (error) return setError(errMsg(error))
    void load()
  }

  async function deleteDuel() {
    if (!confirm(t.duel.confirmDelete)) return
    const { error } = await supabase.from('duels').delete().eq('id', duel.id)
    if (error) return setError(errMsg(error))
    nav(`/league/${league.id}`)
  }

  const othersToRate = entries.filter((e) => e.user_id !== me)
  const myRatingCount = ratings.filter((r) => r.rater_id === me).length
  const ordered =
    duel.status === 'closed' ? [...entries].sort((a, b) => (scores.get(a.id)?.rank ?? 999) - (scores.get(b.id)?.rank ?? 999)) : entries
  // chefs who shopped, tested or noted ideas but never handed in a plate
  const noPlate = [...new Set([...(notebook?.purchases ?? []), ...(notebook?.tests ?? []), ...(notebook?.ideas ?? [])].map((x) => x.user_id))].filter(
    (uid) => !entries.some((e) => e.user_id === uid),
  )
  const missing = members.filter((m) => !submitters.includes(m.user_id))

  return (
    <div>
      <Link to={`/league/${league.id}`} className="back-link">← {league.name}</Link>

      <section className="arena rise">
        <IngredientIcon id={duel.ingredient_id} burst alt={ingredientName} />
        <div className="arena-info">
          <div className="row center-y wrap">
            <span className="kicker">{t.duel.kicker}</span>
            <StatusBadge status={duel.status} />
          </div>
          <h1 className="arena-name steel-text">{ingredientName}</h1>
          {produce && <span className="muted small">{t.categories[produce.category]}</span>}
          <div className="arena-stats">
            <div className="stat">
              <span className="label">{t.duel.budget}</span>
              <span className="value coin">💰 {money(duel.budget, league.currency)}</span>
            </div>
            <div className="stat">
              <span className="label">{t.duel.cookBy}</span>
              <span className="value">{dateTime(duel.cook_deadline)}</span>
            </div>
          </div>
          {duel.status === 'open' && <Countdown to={duel.cook_deadline} />}
          <p className="muted small">
            {t.duel.inSeasonFor} {duel.countries.map((c) => getCountry(c)?.flag ?? c).join(' ')} · {t.duel.drawnAmong(duel.pool_size)}
          </p>
        </div>
      </section>

      {isAdmin && (
        <div className="admin-bar">
          <span className="kicker">👑 {t.common.admin}</span>
          {duel.status !== 'open' && <button onClick={() => setStatus('open')}>↩ {t.duel.reopen}</button>}
          {duel.status !== 'judging' && <button onClick={() => setStatus('judging')}>⚖️ {t.duel.startJudging}</button>}
          {duel.status !== 'closed' && <button className="primary" onClick={() => setStatus('closed')}>🏁 {t.duel.close}</button>}
          <button className="danger" onClick={deleteDuel}>{t.duel.deleteDuel}</button>
        </div>
      )}

      {duel.status === 'open' && (
        <>
          <h2>⚔️ {t.duel.lineup}</h2>
          <div className="lineup">
            {members.map((m, i) => {
              const ready = submitters.includes(m.user_id)
              return (
                <Fragment key={m.user_id}>
                  {i > 0 && <span className="vs">VS</span>}
                  <div className={`fighter ${ready ? 'ready' : 'waiting'}`}>
                    <ChefAvatar id={m.user_id} name={name(m.user_id)} country={profiles.get(m.user_id)?.country} />
                    <span className="fname">{name(m.user_id)}</span>
                    <span className="fstate">{ready ? `✔ ${t.duel.ready}` : t.duel.cooking}</span>
                  </div>
                </Fragment>
              )
            })}
          </div>

          <h2>📓 {t.notebook.title}</h2>
          {notebook ? (
            <>
              <p className="muted small">🔒 {t.notebook.hidden}</p>
              {!mine.ideas && <p className="warn small">⚠️ {t.notebook.needsUpdate}</p>}
              <div className="grid two notebook">
                {mine.ideas && <IdeaList duel={duel} ideas={mine.ideas} onChanged={refreshNotebook} />}
                <ShoppingList duel={duel} currency={league.currency} items={mine.purchases} ingredientName={ingredientName} onChanged={refreshNotebook} />
                <TestLog duel={duel} tests={mine.tests} onChanged={refreshNotebook} />
              </div>
            </>
          ) : (
            <p className="warn small">⚠️ {t.notebook.needsUpdate}</p>
          )}

          <h2>📝 {t.duel.yourRecipe}</h2>
          <p className="muted small">{t.duel.hidden}</p>
          {myEntry && editing !== myEntry.id ? (
            <div className="entries">
              <EntryCard entry={myEntry} currency={league.currency} budget={duel.budget} author={t.duel.you} onEdit={() => setEditing(myEntry.id)} />
            </div>
          ) : (
            <EntryForm duel={duel} ingredientName={ingredientName} currency={league.currency} entry={myEntry} ownerId={me} purchases={mine.purchases} onSaved={reload} onCancel={myEntry ? () => setEditing(null) : undefined} />
          )}
        </>
      )}

      {duel.status === 'judging' && <p className="info">⚖️ {t.duel.judgingInfo(myRatingCount, othersToRate.length)}</p>}

      {duel.status === 'closed' && entries.length > 0 && <Podium entries={ordered} scores={scores} name={name} />}

      {duel.status !== 'open' && (
        <section>
          <h2>{duel.status === 'closed' ? `🏁 ${t.duel.results}` : `🍽️ ${t.duel.plates}`}</h2>
          {entries.length === 0 && <p className="muted">{t.duel.noRecipe}</p>}
          <div className="entries">
            {ordered.map((e) =>
              editing === e.id ? (
                <EntryForm key={e.id} duel={duel} ingredientName={ingredientName} currency={league.currency} entry={e} ownerId={e.user_id} purchases={notesOf(e.user_id).purchases} onSaved={reload} onCancel={() => setEditing(null)} />
              ) : (
                <EntryCard
                  key={e.id}
                  entry={e}
                  currency={league.currency}
                  budget={duel.budget}
                  author={name(e.user_id)}
                  score={duel.status === 'closed' ? scores.get(e.id) : undefined}
                  notes={notesOf(e.user_id)}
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
          {noPlate.map((uid) => (
            <div key={uid} className="card stack">
              <strong>📓 {t.notebook.noPlate(name(uid))}</strong>
              <NotebookDetails notes={notesOf(uid)} currency={league.currency} />
            </div>
          ))}
          {isAdmin && missing.length > 0 && (
            <div className="muted small">
              {t.duel.missing} {missing.map((m) => name(m.user_id)).join(', ')}.{' '}
              {missing.map((m) =>
                editing === `new:${m.user_id}` ? (
                  <EntryForm key={m.user_id} duel={duel} ingredientName={ingredientName} currency={league.currency} entry={null} ownerId={m.user_id} purchases={notesOf(m.user_id).purchases} onSaved={reload} onCancel={() => setEditing(null)} />
                ) : (
                  <button key={m.user_id} className="link small" onClick={() => setEditing(`new:${m.user_id}`)}>
                    {t.duel.addFor(name(m.user_id))}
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
  notes,
  onEdit,
  children,
}: {
  entry: Entry
  currency: string
  budget: number
  author: string
  score?: EntryScore
  /** the chef's shopping list + tests, shown once revealed */
  notes?: Notebook
  onEdit?: () => void
  children?: ReactNode
}) {
  const { t } = useI18n()
  const url = photoUrl(entry.photo_path)
  const over = entry.cost != null && Number(entry.cost) > Number(budget)
  const medal = s?.rank === 1 ? '🥇' : s?.rank === 2 ? '🥈' : s?.rank === 3 ? '🥉' : null
  return (
    <article className="card entry rise">
      <div className="entry-media">
        {medal && <span className="rank-tag">{medal}</span>}
        {s && s.votes > 0 && (
          <div className="score-badge" title={t.duel.votes(s.votes)}>
            <strong>{score(s.score)}</strong>
            <span>/10</span>
          </div>
        )}
        {url ? (
          <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={entry.title} className="photo" loading="lazy" /></a>
        ) : (
          <div className="photo placeholder">📷 {t.duel.noPhoto}</div>
        )}
        <div className="caption">
          <h3>{entry.title}</h3>
          <span className="by">{t.duel.by(author)}</span>
        </div>
      </div>
      <div className="entry-body stack">
        <p style={{ margin: 0 }}>
          <span className="coin">💰 {money(entry.cost, currency)}</span>
          {over && <span className="tag-over">{t.duel.overBudget}</span>}
        </p>
        {s && s.votes > 0 && (
          <div className="criteria">
            <span>😋 <b>{score(s.taste)}</b></span>
            <span>🎨 <b>{score(s.presentation)}</b></span>
            <span>💡 <b>{score(s.creativity)}</b></span>
            <span className="muted small">({t.duel.votes(s.votes)})</span>
          </div>
        )}
        {entry.ingredients && (
          <details>
            <summary>{t.duel.ingredients}</summary>
            <pre className="prewrap">{entry.ingredients}</pre>
          </details>
        )}
        {entry.steps && (
          <details>
            <summary>{t.duel.recipe}</summary>
            <pre className="prewrap">{entry.steps}</pre>
          </details>
        )}
        {notes && <NotebookDetails notes={notes} currency={currency} />}
        {entry.notes && <blockquote className="prewrap">{entry.notes}</blockquote>}
        {onEdit && (
          <div>
            <button className="link small" onClick={onEdit}>✏️ {t.common.edit}</button>
          </div>
        )}
        {children}
      </div>
    </article>
  )
}

function Podium({ entries, scores, name }: { entries: Entry[]; scores: Map<string, EntryScore>; name: (uid: string) => string }) {
  const top = entries.filter((e) => (scores.get(e.id)?.rank ?? 99) <= 3).slice(0, 3)
  if (top.length === 0) return null
  return (
    <div className="podium">
      {top.map((e) => {
        const s = scores.get(e.id)!
        return (
          <div key={e.id} className={`podium-step rank-${s.rank} rise`}>
            {s.rank === 1 && <span className="crown">👑</span>}
            <ChefAvatar id={e.user_id} name={name(e.user_id)} />
            <span className="pname">{name(e.user_id)}</span>
            <span className="pdish">{e.title}</span>
            <div className="pillar">
              <span>
                {s.rank}
                <span className="pscore">{score(s.score)}/10</span>
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Comments({ ratings, name }: { ratings: Rating[]; name: (uid: string) => string }) {
  const { t } = useI18n()
  const withText = ratings.filter((r) => r.comment.trim())
  if (withText.length === 0) return null
  return (
    <div className="comments">
      <span className="kicker">{t.duel.judgesRemarks}</span>
      {withText.map((r) => (
        <p key={r.id} className="small">
          <strong>{name(r.rater_id)}</strong> ({score((r.taste + r.presentation + r.creativity) / 3)}) — {r.comment}
        </p>
      ))}
    </div>
  )
}
