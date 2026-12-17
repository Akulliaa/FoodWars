import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scoreEntries, standings } from './scoring.ts'
import type { Entry, Rating } from './types.ts'

const entry = (id: string, user: string, cost: number | null): Entry => ({
  id, duel_id: 'd', user_id: user, title: id, ingredients: '', steps: '', cost, photo_path: null, notes: '', created_at: '', updated_at: '',
})
const rating = (entry_id: string, rater: string, t: number, p: number, c: number): Rating => ({
  id: entry_id + rater, entry_id, rater_id: rater, taste: t, presentation: p, creativity: c, comment: '', created_at: '',
})

test('ranks by average score, over-budget dishes last, ties share rank', () => {
  const entries = [entry('a', 'A', 9), entry('b', 'B', 15), entry('c', 'C', 10), entry('d', 'D', null), entry('e', 'E', 5)]
  const ratings = [
    rating('a', 'B', 6, 6, 6), rating('a', 'C', 8, 8, 8), // 7
    rating('b', 'A', 10, 10, 10), // 10 but over budget
    rating('c', 'A', 7, 7, 7), // 7 → tie with a
    rating('d', 'A', 5, 5, 5), // 5
  ]
  const s = scoreEntries(entries, ratings, 10)
  const byId = Object.fromEntries(s.map((x) => [x.entryId, x]))
  assert.equal(byId.a.score, 7)
  assert.equal(byId.a.votes, 2)
  assert.equal(byId.a.rank, 1)
  assert.equal(byId.c.rank, 1)
  assert.equal(byId.d.rank, 3)
  assert.equal(byId.b.overBudget, true)
  assert.equal(byId.b.rank, 4)
  assert.equal(byId.e.rank, null)
  assert.equal(s[s.length - 1].entryId, 'e')

  const st = standings([s])
  assert.equal(st[0].points, 5)
  assert.equal(st.find((x) => x.userId === 'E')!.points, 1)
  assert.equal(st.find((x) => x.userId === 'B')!.points, 1)
})
