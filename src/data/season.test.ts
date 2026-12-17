import { test } from 'node:test'
import assert from 'node:assert/strict'
import { commonSeasonal, drawIngredient, isInSeason, monthsBetween } from './season.ts'
import { PRODUCE, getProduce } from './produce.ts'
import { COUNTRIES } from './countries.ts'

test('every produce item has valid months and unique id', () => {
  const ids = new Set<string>()
  for (const p of PRODUCE) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`)
    ids.add(p.id)
    for (const mo of [...p.t, ...(p.m ?? [])]) assert.ok(mo >= 1 && mo <= 12, `${p.id} bad month ${mo}`)
  }
})

test('there is always something in season for every country/month', () => {
  for (const c of COUNTRIES) {
    for (let mo = 1; mo <= 12; mo++) {
      assert.ok(commonSeasonal([c.code], [mo]).length >= 5, `${c.code} month ${mo}`)
    }
  }
})

test('a France + Spain + Belgium group always has a shared pool across month boundaries', () => {
  for (let mo = 1; mo <= 12; mo++) {
    const next = (mo % 12) + 1
    assert.ok(commonSeasonal(['FR', 'ES', 'BE'], [mo, next]).length >= 3, `months ${mo}-${next}`)
  }
})

test('asparagus: in season in France in May, not in December; flipped in Australia', () => {
  const a = getProduce('asparagus')!
  assert.equal(isInSeason(a, 'FR', 5), true)
  assert.equal(isInSeason(a, 'FR', 12), false)
  assert.equal(isInSeason(a, 'AU', 11), true)
  assert.equal(isInSeason(a, 'AU', 5), false)
})

test('mediterranean override is used', () => {
  const s = getProduce('strawberry')!
  assert.equal(isInSeason(s, 'ES', 3), true)
  assert.equal(isInSeason(s, 'FR', 3), false)
})

test('draw only returns items common to all countries and avoids exclusions', () => {
  const pool = commonSeasonal(['FR', 'IT'], [12, 1])
  const excluded = pool.slice(0, pool.length - 1).map((p) => p.id)
  const res = drawIngredient(['FR', 'IT'], [12, 1], { exclude: excluded, rng: () => 0.5 })
  assert.ok(res)
  assert.equal(res.item.id, pool[pool.length - 1].id)
})

test('draw falls back to full pool when everything is excluded', () => {
  const pool = commonSeasonal(['FR'], [12])
  const res = drawIngredient(['FR'], [12], { exclude: pool.map((p) => p.id), rng: () => 0 })
  assert.ok(res)
  assert.equal(res.pool.length, pool.length)
})

test('unknown countries / empty input yield null', () => {
  assert.equal(drawIngredient([], [1]), null)
  assert.equal(drawIngredient(['XX'], [1]), null)
})

test('monthsBetween', () => {
  assert.deepEqual(monthsBetween(new Date(2026, 11, 28), new Date(2027, 0, 4)), [12, 1])
  assert.deepEqual(monthsBetween(new Date(2026, 4, 3), new Date(2026, 4, 10)), [5])
})
