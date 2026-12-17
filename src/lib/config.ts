/** Strip whitespace and surrounding quotes that often sneak in when pasting values. */
export function cleanValue(v: string | undefined): string {
  return (v ?? '').trim().replace(/^['"]|['"]$/g, '').trim()
}

/**
 * Normalise whatever was pasted as the Supabase URL into https://<ref>.supabase.co
 * Accepts e.g. "https://abc.supabase.co/rest/v1/", "abc.supabase.co",
 * or the dashboard link "https://supabase.com/dashboard/project/abc".
 */
export function normalizeSupabaseUrl(raw: string | undefined): string {
  const v = cleanValue(raw)
  if (!v) return ''
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`)
  } catch {
    return v
  }
  const dash = u.hostname.endsWith('supabase.com') && u.pathname.match(/\/project\/([a-z0-9]+)/i)
  if (dash) return `https://${dash[1]}.supabase.co`
  return u.origin
}
