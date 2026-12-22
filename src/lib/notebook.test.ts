import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dishCost, mergeIngredients, totalSpent } from './notebook.ts'
import type { Purchase } from './types.ts'

const buy = (name: string, price: number, in_dish = true, quantity = ''): Purchase => ({
  id: name, duel_id: 'd', user_id: 'u', name, quantity, price, in_dish, created_at: '',
})
const eur = (n: number) => n.toFixed(2)

test('dish cost ignores trial-only purchases, total spent does not', () => {
  const items = [buy('leek', 2.5), buy('cream', 1.2), buy('trial leek', 3, false)]
  assert.equal(dishCost(items), 3.7)
  assert.equal(totalSpent(items), 6.7)
})

test('totals have no floating point dust and accept numeric strings', () => {
  assert.equal(totalSpent([buy('a', 0.1), buy('b', 0.2)]), 0.3)
  assert.equal(totalSpent([buy('a', '1.10' as unknown as number), buy('b', '2.20' as unknown as number)]), 3.3)
  assert.equal(totalSpent([]), 0)
})

test('mergeIngredients lists the dish purchases and keeps what was typed', () => {
  const items = [buy('leek', 2.5, true, '500 g'), buy('onion', 0.3), buy('trial leek', 3, false)]
  assert.equal(mergeIngredients('', items, eur), '500 g leek — 2.50\nonion — 0.30')
  assert.equal(mergeIngredients('salt\n', items, eur), 'salt\n500 g leek — 2.50\nonion — 0.30')
})

test('mergeIngredients twice adds nothing new', () => {
  const items = [buy('leek', 2.5, true, '500 g')]
  const once = mergeIngredients('salt', items, eur)
  assert.equal(mergeIngredients(once, items, eur), once)
})
