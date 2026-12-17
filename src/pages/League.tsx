import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.tsx'
import { supabase, errMsg } from '../lib/supabase.ts'
import { fetchDuels, fetchEntries, fetchLeague, fetchRatings } from '../lib/api.ts'
import { scoreEntries, standings, type Standing } from '../lib/scoring.ts'
import { date, money, score } from '../lib/format.ts'
import { useI18n } from '../i18n/index.tsx'
import { getProduce, produceName } from '../data/produce.ts'
import type { Duel, League, Member, Profile } from '../lib/types.ts'
import DrawPanel from '../components/DrawPanel.tsx'
import StatusBadge from '../components/StatusBadge.tsx'
import IngredientIcon from '../components/IngredientIcon.tsx'
import ChefAvatar from '../components/ChefAvatar.tsx'
import Countdown from '../components/Countdown.tsx'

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
  const { t, lang } = useI18n()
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
  if (!data) return <p className="muted">{t.common.loading}</p>

  const { league, members, profiles, duels, table, winners } = data
  const me = session!.user.id
  const isAdmin = members.some((m) => m.user_id === me && m.role === 'admin')
  const name = (uid: string) => profiles.get(uid)?.display_name ?? t.common.unknownChef
  const ingredient = (d: Duel) => {
    const p = getProduce(d.ingredient_id)
    return p ? produceName(p, lang) : d.ingredient_name
  }
  const active = duels.filter((d) => d.status !== 'closed')
  const closed = duels.filter((d) => d.status === 'closed')
  const memberCountries = members.map((m) => profiles.get(m.user_id)?.country).filter((c): c is string => !!c)

  async function copyInvite() {
    await navigator.clipboard.writeText(t.league.inviteMessage(league.name, window.location.origin + window.location.pathname, league.invite_code))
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
    if (!confirm(leaving ? t.league.confirmLeave : t.league.confirmRemove(name(uid)))) return
    const { error } = await supabase.from('league_members').delete().eq('league_id', league.id).eq('user_id', uid)
    if (error) return setError(errMsg(error))
    if (leaving) nav('/')
    else void load()
  }

  return (
    <div>
      <div className="league-head">
        <div>
          <h1 className="fire-text">{league.name}</h1>
          <p className="muted">{t.league.summary(money(league.default_budget, league.currency), members.length)}</p>
        </div>
        <div className="invite">
          <span className="kicker">{t.league.inviteCode}</span>
          <code className="code">{league.invite_code}</code>
          <button onClick={copyInvite}>{copied ? `✅ ${t.league.copied}` : `📋 ${t.league.copyInvite}`}</button>
        </div>
      </div>

      <section>
        <h2>{t.league.currentDuel}</h2>
        {active.length === 0 && <p className="muted">{isAdmin ? t.league.noDuelAdmin : t.league.noDuelMember}</p>}
        <div className="grid two">
          {active.map((d) => (
            <Link key={d.id} to={`/duel/${d.id}`} className="card duel-card rise">
              <IngredientIcon id={d.ingredient_id} size={96} burst />
              <div>
                <StatusBadge status={d.status} />
                <h3 className="fire-text">{ingredient(d)}</h3>
                <p className="small" style={{ margin: '0 0 0.5rem' }}>
                  <span className="coin">💰 {money(d.budget, league.currency)}</span>
                  {d.status !== 'open' && <span className="muted"> · {t.league.cookedOn(date(d.cook_deadline))}</span>}
                </p>
                {d.status === 'open' && <Countdown to={d.cook_deadline} />}
              </div>
            </Link>
          ))}
        </div>
        {isAdmin && <DrawPanel league={league} countries={memberCountries} pastDuels={duels} />}
      </section>

      <div className="grid two">
        <section>
          <h2>🏆 {t.league.leaderboard}</h2>
          {table.length === 0 ? (
            <p className="muted">{t.league.finishToSee}</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t.league.colChef}</th>
                  <th title={t.league.pointsHelp}>{t.league.colPts}</th>
                  <th>{t.league.colWins}</th>
                  <th>{t.league.colDuels}</th>
                  <th>{t.league.colAvg}</th>
                </tr>
              </thead>
              <tbody>
                {table.map((s, i) => (
                  <tr key={s.userId}>
                    <td className="rank">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                    <td>
                      <span className="chef-inline">
                        <ChefAvatar id={s.userId} name={name(s.userId)} size={30} />
                        {name(s.userId)}
                      </span>
                    </td>
                    <td className="pts">{s.points}</td>
                    <td>{s.wins}</td>
                    <td>{s.duels}</td>
                    <td>{score(s.avgScore)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="muted small">{t.league.pointsHelp}</p>
        </section>

        <section>
          <h2>👨‍🍳 {t.league.chefs}</h2>
          <ul className="members">
            {members.map((m) => (
              <li key={m.user_id}>
                <span className="chef-inline">
                  <ChefAvatar id={m.user_id} name={name(m.user_id)} country={profiles.get(m.user_id)?.country} size={36} />
                  <span>
                    {name(m.user_id)} {m.role === 'admin' && <span title={t.common.admin}>👑</span>}
                    {m.user_id === me && <span className="muted small"> ({t.common.you})</span>}
                  </span>
                </span>
                <span className="actions">
                  {isAdmin && m.user_id !== me && (
                    <>
                      <button className="link small" onClick={() => setRole(m.user_id, m.role === 'admin' ? 'member' : 'admin')}>
                        {m.role === 'admin' ? t.league.demote : t.league.makeAdmin}
                      </button>
                      <button className="link small danger" onClick={() => removeMember(m.user_id)}>{t.league.remove}</button>
                    </>
                  )}
                  {m.user_id === me && <button className="link small danger" onClick={() => removeMember(me)}>{t.league.leave}</button>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <h2>📜 {t.league.history}</h2>
        {closed.length === 0 && <p className="muted">{t.league.noHistory}</p>}
        <div className="history">
          {closed.map((d) => (
            <Link key={d.id} to={`/duel/${d.id}`} className="history-row">
              <IngredientIcon id={d.ingredient_id} size={40} />
              <span className="grow name">{ingredient(d)}</span>
              <span className="muted small">{date(d.starts_at)}</span>
              <span className="small">🏆 {(winners.get(d.id) ?? []).map(name).join(', ') || '—'}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
