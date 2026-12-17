import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanValue, normalizeSupabaseUrl } from './config.ts'

test('normalizeSupabaseUrl', () => {
  const ok = 'https://abcd.supabase.co'
  for (const v of [ok, ok + '/', ok + '/rest/v1/', ok + '/rest/v1', ' ' + ok + ' ', `"${ok}"`, 'abcd.supabase.co', 'https://supabase.com/dashboard/project/abcd', 'https://supabase.com/dashboard/project/abcd/settings/api']) {
    assert.equal(normalizeSupabaseUrl(v), ok, v)
  }
  assert.equal(normalizeSupabaseUrl('http://localhost:54321/'), 'http://localhost:54321')
  assert.equal(normalizeSupabaseUrl(undefined), '')
})

test('cleanValue', () => {
  assert.equal(cleanValue(' "sb_publishable_x" \n'), 'sb_publishable_x')
})
