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

/**
 * Supabase Auth needs an email, but players only choose a username.
 * We derive a hidden, never-used address from it: "chef_42" → "chef_42@foodwars.local".
 * Nothing is ever sent there ("Confirm email" must be OFF in Supabase).
 */
export const USERNAME_DOMAIN = 'foodwars.local'
export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase()
}

export function usernameToEmail(raw: string): string {
  const v = raw.trim()
  // accounts created before the username switch still sign in with their real email
  if (v.includes('@')) return v.toLowerCase()
  return `${normalizeUsername(v)}@${USERNAME_DOMAIN}`
}

export function emailToUsername(email: string | undefined): string {
  if (!email) return ''
  return email.endsWith(`@${USERNAME_DOMAIN}`) ? email.slice(0, -USERNAME_DOMAIN.length - 1) : email
}
