import { supabase } from './supabase.ts'
import type { Duel, Entry, Idea, League, Member, Profile, Purchase, Rating, RecipeTest } from './types.ts'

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

export interface Notebook {
  purchases: Purchase[]
  tests: RecipeTest[]
  /** null = this table is still missing from the database */
  ideas: Idea[] | null
}

/** null when the table doesn't exist yet in this database. */
async function ifTable<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p
  } catch (e) {
    const code = (e as { code?: string } | null)?.code
    if (code === 'PGRST205' || code === '42P01') return null
    throw e
  }
}

/** Shopping lists, tested recipes and ideas of a duel. RLS only returns our own while it's open.
 *  null = the database hasn't been updated with the latest schema.sql yet (the rest of the duel still works). */
export async function fetchNotebook(duelId: string): Promise<Notebook | null> {
  const read = <T>(table: NotebookTable) =>
    ifTable(unwrap<T[]>(supabase.from(table).select('*').eq('duel_id', duelId).order('created_at')))
  const [purchases, tests, ideas] = await Promise.all([read<Purchase>('purchases'), read<RecipeTest>('recipe_tests'), read<Idea>('ideas')])
  return purchases && tests && { purchases, tests, ideas }
}

export type NotebookTable = 'purchases' | 'recipe_tests' | 'ideas'
/** What a write ended with: 'locked' = judging started in the meantime, so the security rules refused it. */
export type WriteResult = 'ok' | 'locked'

async function write(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<WriteResult> {
  try {
    // updates/deletes refused by row level security aren't errors, they just touch no row
    return (await unwrap<unknown[]>(q)).length > 0 ? 'ok' : 'locked'
  } catch (e) {
    if ((e as { code?: string } | null)?.code === '42501') return 'locked'
    throw e
  }
}

export const saveNote = (table: NotebookTable, id: string | null, row: Partial<Purchase> | Partial<RecipeTest> | Partial<Idea>) =>
  write(id ? supabase.from(table).update(row).eq('id', id).select('id') : supabase.from(table).insert(row).select('id'))

export const deleteNote = (table: NotebookTable, id: string) => write(supabase.from(table).delete().eq('id', id).select('id'))
