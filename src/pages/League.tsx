import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import { fetchDuels, fetchEntries, fetchLeague, fetchRatings } from '../lib/api.ts'
import { scoreEntries, standings, type Standing } from '../lib/scoring.ts'
import { date, money, score, timeLeft } from '../lib/format.ts'
import { getCountry } from '../data/countries.ts'
import { getProduce } from '../data/produce.ts'
import type { Duel, League, Member, Profile } from '../lib/types.ts'
import DrawPanel from '../components/DrawPanel.tsx'
import StatusBadge from '../components/StatusBadge.tsx'

interface Data {
  league: League
  members: Member[]
  profiles: Map<string, Profile>
  duels: Duel[]
  table: Standing[]
  winners: Map<string, string[]>
}

export default function LeaguePage() {
  const { id } = useParams()
  const { session } = useAuth()
  const nav = useNavigate()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    try {
      const [{ league, members, profiles }, duels] = await Promise.all([fetchLeague(id!), fetchDuels(id!)])
      const closed = duels.filter((d) => d.status === 'closed')
      const entries = await fetchEntries(closed.map((d) => d.id))
      const ratings = await fetchRatings(entries.map((e) => e.id))
      const perDuel = closed.map((d) => scoreEntries(entries.filter((e) => e.duel_id === d.id), ratings, d.budget))
      const winners = new Map(closed.map((d, i) => [d.id, perDuel[i].filter((s) => s.rank === 1).map((s) => s.userId)]))
      setData({ league, members, profiles, duels, table: standings(perDuel), winners })
    } catch (e) {
      setError(errMsg(e))
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  if (error) return <p className="error">{error}</p>
  if (!data) return <p className="muted">Loading…</p>

  const { league, members, profiles, duels, table, winners } = data
  const me = session!.user.id
  const isAdmin = members.some((m) => m.user_id === me && m.role === 'admin')
  const name = (uid: string) => profiles.get(uid)?.display_name ?? 'Unknown chef'
  const active = duels.filter((d) => d.status !== 'closed')
  const memberCountries = members.map((m) => profiles.get(m.user_id)?.country).filter((c): c is string => !!c)

  async function copyInvite() {
    const text = `Join my FoodWars league "${league.name}"! Sign up at ${window.location.origin}${window.location.pathname} and use invite code ${league.invite_code}`
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function setRole(uid: string, role: 'admin' | 'member') {
    const { error } = await supabase.from('league_members').update({ role }).eq('league_id', league.id).eq('user_id', uid)
    if (error) return setError(errMsg(error))
    void load()
  }

  async function removeMember(uid: string) {
    const leaving = uid === me
    if (!confirm(leaving ? 'Leave this league?' : `Remove ${name(uid)} from the league?`)) return
    const { error } = await supabase.from('league_members').delete().eq('league_id', league.id).eq('user_id', uid)
    if (error) return setError(errMsg(error))
    if (leaving) nav('/')
    else void load()
  }

  return (
    <div>
      <div className="row space">
        <div>
          <h1>{league.name}</h1>
          <p className="muted">
            Default budget {money(league.default_budget, league.currency)} · {members.length} chef{members.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="invite">
          <span className="muted small">Invite code</span>
          <code className="code">{league.invite_code}</code>
          <button onClick={copyInvite}>{copied ? '✅ Copied' : '📋 Copy invite'}</button>
        </div>
      </div>

      <section>
        <h2>Current duel</h2>
        {active.length === 0 && <p className="muted">No duel running. {isAdmin ? 'Draw an ingredient below to start one!' : 'Ask an admin to start one.'}</p>}
        <div className="grid">
          {active.map((d) => {
            const p = getProduce(d.ingredient_id)
            return (
              <Link key={d.id} to={`/duel/${d.id}`} className="card duel-card">
                <span className="emoji big">{p?.emoji ?? '🍽️'}</span>
                <div>
                  <h3>{d.ingredient_name}</h3>
                  <StatusBadge status={d.status} />
                  <p className="muted small">
                    Budget {money(d.budget, league.currency)} · {d.status === 'open' ? timeLeft(d.cook_deadline) : `cooked ${date(d.cook_deadline)}`}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
        {isAdmin && <DrawPanel league={league} countries={memberCountries} pastDuels={duels} />}
      </section>

      <div className="grid two">
        <section>
          <h2>🏆 Leaderboard</h2>
          {table.length === 0 ? (
            <p className="muted">Finish a duel to see the standings.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Chef</th>
                  <th title="1st = 5, 2nd = 3, 3rd = 2, took part = 1">Pts</th>
                  <th>Wins</th>
                  <th>Duels</th>
                  <th>Avg</th>
                </tr>
              </thead>
              <tbody>
                {table.map((s, i) => (
                  <tr key={s.userId}>
                    <td>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                    <td>{name(s.userId)}</td>
                    <td><strong>{s.points}</strong></td>
                    <td>{s.wins}</td>
                    <td>{s.duels}</td>
                    <td>{score(s.avgScore)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section>
          <h2>👩‍🍳 Chefs</h2>
          <ul className="members">
            {members.map((m) => {
              const p = profiles.get(m.user_id)
              const c = getCountry(p?.country)
              return (
                <li key={m.user_id}>
                  <span>
                    {c?.flag} {name(m.user_id)} {m.role === 'admin' && <span title="admin">👑</span>}
                    {m.user_id === me && <span className="muted small"> (you)</span>}
                  </span>
                  <span className="actions">
                    {isAdmin && m.user_id !== me && (
                      <>
                        <button className="link small" onClick={() => setRole(m.user_id, m.role === 'admin' ? 'member' : 'admin')}>
                          {m.role === 'admin' ? 'Demote' : 'Make admin'}
                        </button>
                        <button className="link small danger" onClick={() => removeMember(m.user_id)}>Remove</button>
                      </>
                    )}
                    {m.user_id === me && <button className="link small danger" onClick={() => removeMember(me)}>Leave</button>}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section>
        <h2>📚 Duel history</h2>
        {duels.filter((d) => d.status === 'closed').length === 0 && <p className="muted">No finished duels yet.</p>}
        <div className="history">
          {duels
            .filter((d) => d.status === 'closed')
            .map((d) => (
              <Link key={d.id} to={`/duel/${d.id}`} className="history-row">
                <span className="emoji">{getProduce(d.ingredient_id)?.emoji ?? '🍽️'}</span>
                <span className="grow">{d.ingredient_name}</span>
                <span className="muted small">{date(d.starts_at)}</span>
                <span className="small">🏆 {(winners.get(d.id) ?? []).map(name).join(', ') || '—'}</span>
              </Link>
            ))}
        </div>
      </section>
    </div>
  )
}
