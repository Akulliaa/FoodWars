import type { Entry, Rating } from './types.ts'

export interface EntryScore {
  entryId: string
  userId: string
  /** average of (taste + presentation + creativity) / 3 over all raters, 0..10; null if unrated */
  score: number | null
  taste: number | null
  presentation: number | null
  creativity: number | null
  votes: number
  overBudget: boolean
  rank: number | null
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function scoreEntries(entries: Entry[], ratings: Rating[], budget: number): EntryScore[] {
  const scores: EntryScore[] = entries.map((e) => {
    const rs = ratings.filter((r) => r.entry_id === e.id)
    return {
      entryId: e.id,
      userId: e.user_id,
      score: avg(rs.map((r) => (r.taste + r.presentation + r.creativity) / 3)),
      taste: avg(rs.map((r) => r.taste)),
      presentation: avg(rs.map((r) => r.presentation)),
      creativity: avg(rs.map((r) => r.creativity)),
      votes: rs.length,
      overBudget: e.cost != null && Number(e.cost) > Number(budget),
      rank: null,
    }
  })
  // Over-budget dishes are ranked after every in-budget dish (rule of the game).
  const ranked = scores
    .filter((s) => s.score != null)
    .sort((a, b) => Number(a.overBudget) - Number(b.overBudget) || b.score! - a.score!)
  let prev: EntryScore | null = null
  ranked.forEach((s, i) => {
    s.rank = prev && prev.score === s.score && prev.overBudget === s.overBudget ? prev.rank : i + 1
    prev = s
  })
  return scores.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
}

export interface Standing {
  userId: string
  duels: number
  wins: number
  podiums: number
  avgScore: number | null
  points: number
}

/** Points per duel: 1st = 5, 2nd = 3, 3rd = 2, participated = 1 */
export function standings(perDuel: EntryScore[][]): Standing[] {
  const map = new Map<string, { duels: number; wins: number; podiums: number; scores: number[]; points: number }>()
  for (const duel of perDuel) {
    for (const s of duel) {
      const st = map.get(s.userId) ?? { duels: 0, wins: 0, podiums: 0, scores: [], points: 0 }
      st.duels++
      if (s.score != null) st.scores.push(s.score)
      if (s.rank === 1) st.wins++
      if (s.rank != null && s.rank <= 3) st.podiums++
      st.points += s.rank === 1 ? 5 : s.rank === 2 ? 3 : s.rank === 3 ? 2 : 1
      map.set(s.userId, st)
    }
  }
  return [...map.entries()]
    .map(([userId, st]) => ({ userId, duels: st.duels, wins: st.wins, podiums: st.podiums, points: st.points, avgScore: avg(st.scores) }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins || (b.avgScore ?? 0) - (a.avgScore ?? 0))
}
