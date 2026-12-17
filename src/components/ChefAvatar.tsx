import type { CSSProperties } from 'react'
import { getCountry } from '../data/countries.ts'

function hue(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360
  return h
}

function initials(name: string): string {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase()
}

/** Hexagonal "fighter" badge with initials, colour derived from the user id, and a country flag. */
export default function ChefAvatar({ id, name, country, size = 44 }: { id: string; name: string; country?: string; size?: number }) {
  const h = hue(id)
  const style = {
    '--size': `${size}px`,
    background: `linear-gradient(145deg, hsl(${h} 85% 58%), hsl(${(h + 40) % 360} 75% 32%))`,
  } as CSSProperties
  const flag = getCountry(country)?.flag
  return (
    <span className="avatar-wrap" title={name}>
      <span className="avatar" style={style}>{initials(name)}</span>
      {flag && <span className="flag">{flag}</span>}
    </span>
  )
}
