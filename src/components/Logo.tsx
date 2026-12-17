/** Original FoodWars mark: a flame rising from a crossed knife & fork. */
export function Flame() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="fw-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff2e1f" />
          <stop offset=".55" stopColor="#ff7a00" />
          <stop offset="1" stopColor="#ffd23f" />
        </linearGradient>
      </defs>
      <path d="M14 58 L46 12 M50 58 L18 12" stroke="#f4c24f" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 8 l4 0 l0 8 M20 8 l-4 0 l0 8" stroke="#f4c24f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path
        d="M32 6 C36 16 46 20 46 34 C46 46 40 54 32 54 C24 54 18 46 18 36 C18 28 22 24 25 20 C25 26 27 30 30 30 C28 22 30 12 32 6Z"
        fill="url(#fw-flame)"
        stroke="#2a0c02"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 30 C35 36 40 38 39 45 C38 50 35 52 32 52 C28 52 25 49 25 45 C25 40 29 38 32 30Z" fill="#fff3c4" />
    </svg>
  )
}

export default function Logo({ big = false }: { big?: boolean }) {
  return (
    <span className={`logo${big ? ' big' : ''}`}>
      <Flame />
      <span>
        <span className="steel-text">Food</span>
        <span className="fire-text w">Wars</span>
      </span>
    </span>
  )
}
