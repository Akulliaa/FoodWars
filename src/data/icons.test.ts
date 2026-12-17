import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ICON_IDS, ingredientIconUri } from './icons.ts'
import { PRODUCE } from './produce.ts'

test('every ingredient has its own illustration', () => {
  for (const p of PRODUCE) assert.ok(ICON_IDS.includes(p.id), `missing icon for ${p.id}`)
})

test('icons are well-formed SVG without NaN/undefined values', () => {
  for (const id of [...ICON_IDS, 'unknown-id']) {
    const uri = ingredientIconUri(id)
    assert.ok(uri.startsWith('data:image/svg+xml'), id)
    const svg = decodeURIComponent(uri.split(',')[1])
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), id)
    assert.ok(!/NaN|undefined|Infinity/.test(svg), `${id} contains an invalid value`)
    // clip-path ids must be unique inside one icon
    const ids = [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1])
    assert.equal(new Set(ids).size, ids.length, `${id} has duplicate element ids`)
  }
})

test('every ingredient has a French name', () => {
  for (const p of PRODUCE) assert.ok(p.fr && p.fr.trim().length > 0, p.id)
})
