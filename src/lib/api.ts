import { supabase } from './supabase.ts'
import type { Duel, Entry, League, Member, Profile, Rating } from './types.ts'

async function unwrap<T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await p
  if (error) throw error
  return data as T
}

export async function fetchLeague(id: string) {
  const [league, members] = await Promise.all([
    unwrap<League>(supabase.from('leagues').select('*').eq('id', id).single()),
    unwrap<Member[]>(supabase.from('league_members').select('*').eq('league_id', id).order('joined_at')),
  ])
  const profiles = await fetchProfiles(members.map((m) => m.user_id))
  return { league, members, profiles }
}

export async function fetchProfiles(ids: string[]): Promise<Map<string, Profile>> {
  if (ids.length === 0) return new Map()
  const rows = await unwrap<Profile[]>(supabase.from('profiles').select('id, display_name, country').in('id', ids))
  return new Map(rows.map((p) => [p.id, p]))
}

export const fetchDuels = (leagueId: string) =>
  unwrap<Duel[]>(supabase.from('duels').select('*').eq('league_id', leagueId).order('starts_at', { ascending: false }))

export const fetchDuel = (id: string) => unwrap<Duel>(supabase.from('duels').select('*').eq('id', id).single())

export const fetchEntries = (duelIds: string[]) =>
  duelIds.length === 0
    ? Promise.resolve([] as Entry[])
    : unwrap<Entry[]>(supabase.from('entries').select('*').in('duel_id', duelIds).order('created_at'))

export const fetchRatings = (entryIds: string[]) =>
  entryIds.length === 0
    ? Promise.resolve([] as Rating[])
    : unwrap<Rating[]>(supabase.from('ratings').select('*').in('entry_id', entryIds))
