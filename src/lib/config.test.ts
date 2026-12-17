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

import { USERNAME_RE, emailToUsername, normalizeUsername, usernameToEmail } from './config.ts'

test('username ↔ hidden email', () => {
  assert.equal(usernameToEmail('  Chef_42 '), 'chef_42@foodwars.local')
  assert.equal(usernameToEmail('Old@Gmail.com'), 'old@gmail.com')
  assert.equal(emailToUsername('chef_42@foodwars.local'), 'chef_42')
  assert.equal(emailToUsername('old@gmail.com'), 'old@gmail.com')
  for (const ok of ['bob', 'chef_42', 'marie.c', 'jean-luc']) assert.ok(USERNAME_RE.test(normalizeUsername(ok)), ok)
  for (const bad of ['ab', 'a b', '_bob', 'x'.repeat(25), 'é', 'bob@x']) assert.ok(!USERNAME_RE.test(normalizeUsername(bad)), bad)
})
