import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cleanValue, normalizeSupabaseUrl } from './config.ts'

const url = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined)
const key = cleanValue(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)

export const isConfigured = Boolean(url && key)

// When not configured we still export a client pointing nowhere so imports type-check;
// the App shows a setup screen instead of using it.
export const supabase: SupabaseClient = createClient(url || 'http://localhost:54321', key || 'missing-key')

export const PHOTO_BUCKET = 'dish-photos'

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
}

/** Supabase errors are plain objects; normalise anything thrown into a readable message. */
export function errMsg(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}
