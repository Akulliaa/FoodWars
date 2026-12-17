// Hand-made, cel-shaded SVG illustrations for every ingredient of produce.ts.
// Style: bold dark outline + hard shadow on the lower-right + glossy highlight (anime "cel" look).
// Each icon is a 64×64 SVG string; IngredientIcon renders it as a data: URI <img> so ids never clash.

const OUT = '#24140b'
const SW = 2.2
let uid = 0
const f = (n: number) => Math.round(n * 10) / 10

// ---------- colour helpers ----------
function mix(hex: string, target: number, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (target - c) * amt))
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('')
}
const dark = (hex: string, amt = 0.3) => mix(hex, 0, amt)
const light = (hex: string, amt = 0.4) => mix(hex, 255, amt)

// ---------- shape helpers ----------
const C = (cx: number, cy: number, r: number) => `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`
const E = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)} ${f(cy)}a${rx} ${ry} 0 1 0 ${f(2 * rx)} 0a${rx} ${ry} 0 1 0 ${f(-2 * rx)} 0Z`

/** Pointed leaf / blade from (x1,y1) to (x2,y2), half-width w. */
function leafD(x1: number, y1: number, x2: number, y2: number, w: number): string {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1
  const px = (-dy / L) * w * 1.3, py = (dx / L) * w * 1.3
  return `M${f(x1)} ${f(y1)}Q${f(mx + px)} ${f(my + py)} ${f(x2)} ${f(y2)}Q${f(mx - px)} ${f(my - py)} ${f(x1)} ${f(y1)}Z`
}

/** Leaf with wavy (curly) edges — kale, lettuce, chard, rhubarb… */
function wavyLeafD(x1: number, y1: number, x2: number, y2: number, w: number, waves: number, amp: number): string {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1
  const nx = -dy / L, ny = dx / L
  const pts: string[] = []
  const N = 48
  for (const side of [1, -1]) {
    for (let i = 0; i <= N; i++) {
      const t = side === 1 ? i / N : 1 - i / N
      const half = w * Math.pow(Math.sin(Math.PI * t), 0.75) + amp * Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 2 * waves)
      const x = x1 + dx * t + nx * half * side
      const y = y1 + dy * t + ny * half * side
      pts.push(`${f(x)} ${f(y)}`)
    }
  }
  return 'M' + pts.join('L') + 'Z'
}

/** Ruffled circle — lettuce / cabbage heads. */
function wavyCircleD(cx: number, cy: number, r: number, waves: number, amp: number): string {
  const pts: string[] = []
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const rr = r + amp * Math.sin(a * waves)
    pts.push(`${f(cx + rr * Math.cos(a))} ${f(cy + rr * Math.sin(a))}`)
  }
  return 'M' + pts.join('L') + 'Z'
}

/** Rounded capsule from (x1,y) to (x2,y), radius r. */
const capsule = (x1: number, x2: number, y: number, r: number) =>
  `M${x1} ${y - r}L${x2} ${y - r}A${r} ${r} 0 0 1 ${x2} ${y + r}L${x1} ${y + r}A${r} ${r} 0 0 1 ${x1} ${y - r}Z`

interface BodyOpts {
  shadow?: string
  /** extra markup drawn inside the shape (clipped), before the cel shadow */
  inner?: string
  /** extra markup drawn inside the shape after the shadow */
  over?: string
  dx?: number
  dy?: number
  sw?: number
}

/** A filled, outlined, cel-shaded shape. */
function body(d: string, color: string, o: BodyOpts = {}): string {
  const id = `k${++uid}`
  const { dx = -2.6, dy = -3, sw = SW } = o
  return (
    `<clipPath id="${id}"><path d="${d}"/></clipPath>` +
    `<g clip-path="url(#${id})"><path d="${d}" fill="${o.shadow ?? dark(color, 0.32)}"/>` +
    `<path d="${d}" fill="${color}" transform="translate(${dx} ${dy})"/>${o.inner ?? ''}${o.over ?? ''}</g>` +
    `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${sw}" stroke-linejoin="round"/>`
  )
}

const hl = (cx: number, cy: number, rx: number, ry: number, rot = -30, op = 0.65) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity="${op}"/>`

const line = (d: string, color = OUT, w = 1.6, op = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`

const dot = (cx: number, cy: number, r: number, color: string, op = 1) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op}"/>`

const g = (transform: string, inner: string) => `<g transform="${transform}">${inner}</g>`

/** leaf with a midrib */
function leaf(x1: number, y1: number, x2: number, y2: number, w: number, color = '#5fae45', rib = true): string {
  return body(leafD(x1, y1, x2, y2, w), color) + (rib ? line(`M${x1} ${y1}L${f(x1 + (x2 - x1) * 0.75)} ${f(y1 + (y2 - y1) * 0.75)}`, dark(color, 0.45), 1.2) : '')
}

// ---------- reusable archetypes ----------
function cabbage(color: string, vein: string): string {
  return (
    body(wavyCircleD(32, 36, 22, 9, 1.4), dark(color, 0.12)) +
    body(C(32, 36, 15), light(color, 0.15), {
      inner: line('M32 51 C30 40 30 30 36 22', vein, 1.6) + line('M32 51 C38 44 44 40 46 34', vein, 1.4) + line('M32 51 C26 46 21 40 19 32', vein, 1.4),
    }) +
    body('M10 40 C8 26 18 16 28 18 C22 24 20 34 24 46 C18 48 12 46 10 40Z', color) +
    body('M54 40 C56 26 46 16 36 18 C42 24 44 34 40 46 C46 48 52 46 54 40Z', color) +
    line('M14 40 C14 32 18 26 24 22', vein, 1.3) +
    line('M50 40 C50 32 46 26 40 22', vein, 1.3) +
    hl(26, 28, 4, 2.4)
  )
}

function fish(back: string, belly: string, extra = '', shine = true): string {
  const d = 'M5 32 C14 19 36 19 46 30 L59 21 L56 32 L59 43 L46 34 C36 45 14 45 5 32Z'
  return (
    body(d, belly, {
      inner: `<path d="M0 0H64V33C44 30 20 29 0 33Z" fill="${back}"/>` + extra,
    }) +
    line('M18 25 C21 29 21 35 18 39', OUT, 1.4) +
    `<circle cx="11.5" cy="30" r="2.6" fill="#fff" stroke="${OUT}" stroke-width="1.2"/>` +
    dot(12, 30, 1.2, OUT) +
    (shine ? hl(30, 27, 7, 1.4, -6, 0.55) : '')
  )
}

function roundFruit(color: string, r = 19, cy = 36): string {
  return body(C(32, cy, r), color) + hl(25, cy - r * 0.45, r * 0.28, r * 0.17)
}

function stem(d: string, color = '#6b4423', w = 3.2): string {
  return line(d, OUT, w + 2.2) + line(d, color, w)
}

function berry(cx: number, cy: number, r: number, color: string): string {
  return body(C(cx, cy, r), color, { dx: -1.2, dy: -1.4, sw: 1.6 }) + dot(cx - r * 0.35, cy - r * 0.35, r * 0.28, '#fff', 0.7)
}

function root(d: string, color: string, rings: string): string {
  return body(d, color, { inner: line(rings, dark(color, 0.35), 1.3) })
}

// ---------- the icons ----------
const ICONS: Record<string, () => string> = {
  // ===== vegetables =====
  artichoke: () => {
    const bract = (x: number, y: number, k = 1) =>
      body(
        `M${f(x - 9 * k)} ${f(y + 5 * k)}C${f(x - 10 * k)} ${f(y - 4 * k)} ${f(x - 4 * k)} ${f(y - 10 * k)} ${x} ${f(y - 12 * k)}C${f(x + 4 * k)} ${f(y - 10 * k)} ${f(x + 10 * k)} ${f(y - 4 * k)} ${f(x + 9 * k)} ${f(y + 5 * k)}C${f(x + 4 * k)} ${f(y + 8 * k)} ${f(x - 4 * k)} ${f(y + 8 * k)} ${f(x - 9 * k)} ${f(y + 5 * k)}Z`,
        '#8db35a',
        { over: `<path d="M${x - 12} ${f(y - 14 * k)}H${x + 12}V${f(y - 6 * k)}H${x - 12}Z" fill="#8a4f8f" opacity=".7"/>` + line(`M${x} ${f(y - 9 * k)}L${x} ${f(y + 3 * k)}`, '#6a8f3a', 1, 0.7) },
      )
    return (
      stem('M32 50 L32 61', '#6f9a3e', 7) +
      bract(32, 15, 0.7) + bract(24, 24, 0.85) + bract(40, 24, 0.85) +
      bract(17, 34, 0.95) + bract(47, 34, 0.95) + bract(32, 32, 0.95) +
      bract(23, 43) + bract(41, 43) + bract(32, 51, 0.95)
    )
  },
  asparagus: () => {
    const spear = (rot: number, c: string) =>
      g(`rotate(${rot} 32 60)`,
        body('M28.5 60 L28.5 16 Q32 5 35.5 16 L35.5 60 Z', c, { dx: -1.4, dy: 0 }) +
        line('M29 20 L32 23 L35 20 M29 28 L32 31 L35 28 M29 37 L32 40 L35 37', '#7b4a8f', 1.3) +
        `<path d="M28.6 13 Q32 4 35.4 13 Q32 16 28.6 13Z" fill="#8a5a9f" opacity=".8"/>`)
    return spear(-16, '#7cb342') + spear(16, '#7cb342') + spear(-6, '#8bc34a') + spear(6, '#8bc34a') +
      body('M17 44 H47 V50 H17 Z', '#d84343', { dx: 0, dy: -1.5 })
  },
  beetroot: () =>
    stem('M28 24 C26 16 22 12 18 8', '#b0245a', 2.4) + stem('M36 24 C38 16 42 12 46 8', '#b0245a', 2.4) +
    body(leafD(26, 16, 10, 4, 6), '#3f8f3a') + body(leafD(38, 16, 54, 4, 6), '#3f8f3a') +
    line('M26 16 L13 6', '#b0245a', 1.4) + line('M38 16 L51 6', '#b0245a', 1.4) +
    body('M32 22 C46 22 51 33 47 43 C44 50 37 53 33 56 C31 53 24 51 19 45 C13 35 18 22 32 22Z', '#8e1b4a') +
    stem('M33 56 C33 59 32 61 30 62', '#8e1b4a', 1.6) + hl(25, 30, 4, 2.4),
  'black-radish': () =>
    body(leafD(31, 18, 24, 4, 4), '#4f8f3a') + body(leafD(33, 18, 42, 5, 4), '#4f8f3a') +
    body('M32 18 C46 18 52 30 48 42 C45 50 38 53 33 55 C27 53 19 50 16 42 C12 30 18 18 32 18Z', '#2d2a2e', {
      over: line('M20 32 C22 34 24 34 26 32 M38 42 C40 44 42 44 44 42 M26 46 C28 47 30 47 31 46', '#5a5560', 1.2),
    }) +
    stem('M33 55 C33 59 34 61 36 63', '#e8e2d6', 1.6) + hl(25, 27, 5, 2.6, -30, 0.45),
  broccoli: () =>
    body('M25 38 L28 60 L37 60 L40 38 Z', '#a5cf6a', { inner: line('M32 42 L32 58', '#7fa34c', 1.2) }) +
    ['C(20,30,10)', 'C(44,30,10)', 'C(32,20,11)', 'C(26,36,8)', 'C(38,36,8)', 'C(32,30,9)']
      .map((s) => { const [x, y, r] = s.slice(2, -1).split(',').map(Number); return body(C(x, y, r), '#3d8b37', { inner: dot(x - 3, y - 2, 1.6, '#5fb04f') + dot(x + 2, y + 1, 1.4, '#5fb04f') + dot(x - 1, y + 4, 1.3, '#5fb04f') }) })
      .join('') +
    hl(27, 15, 3, 1.6),
  'brussels-sprouts': () => {
    const sprout = (x: number, y: number, r: number) =>
      body(C(x, y, r), '#8bc34a', { inner: line(`M${x} ${y + r} C${x - r * 0.7} ${y} ${x - r * 0.5} ${y - r * 0.6} ${x} ${y - r}`, '#5d8f2e', 1.3) + line(`M${x} ${y + r} C${x + r * 0.8} ${y + r * 0.2} ${x + r * 0.7} ${y - r * 0.5} ${x + r * 0.3} ${y - r * 0.9}`, '#5d8f2e', 1.3) }) +
      hl(x - r * 0.4, y - r * 0.45, r * 0.25, r * 0.15)
    return sprout(32, 24, 12) + sprout(20, 42, 12) + sprout(44, 42, 12)
  },
  butternut: () =>
    stem('M32 11 L32 5', '#7a5a2e', 4) +
    body('M28 10 L36 10 L37 18 C38 26 37 30 41 33 C51 39 51 57 32 59 C13 57 13 39 23 33 C27 30 26 26 27 18 Z', '#e8a752', {
      over: `<path d="M18 46 C22 54 42 54 46 46 C46 52 40 58 32 58 C24 58 18 52 18 46Z" fill="#d08a32" opacity=".7"/>`,
    }) + hl(26, 22, 1.8, 5, 0) + hl(24, 42, 3, 4.5, 20),
  cabbage: () => cabbage('#8fc456', '#c9e7a4'),
  'red-cabbage': () => cabbage('#7d3f91', '#d1a8e0'),
  carrot: () =>
    body(leafD(30, 16, 20, 2, 4), '#4caf50') + body(leafD(32, 16, 33, 1, 4), '#5fbf52') + body(leafD(34, 16, 45, 3, 4), '#4caf50') +
    root('M23 17 C30 13 41 14 42 21 C43 27 36 42 30 57 C29 60 27 60 26 57 C23 44 19 26 23 17Z', '#f57c1f', 'M25 26 L29 26 M33 33 L38 32 M27 40 L31 40 M31 48 L34 48') +
    hl(27, 22, 1.8, 5, 10),
  cauliflower: () =>
    body(leafD(32, 60, 7, 34, 10), '#5c9e3f') + body(leafD(32, 60, 57, 34, 10), '#5c9e3f') +
    [[22, 30, 10], [42, 30, 10], [32, 22, 11], [26, 38, 9], [38, 38, 9], [32, 32, 9]]
      .map(([x, y, r]) => body(C(x, y, r), '#f6f0d8', { shadow: '#d9cfa8', inner: dot(x - 2, y + 2, 1.3, '#e3d9b2') + dot(x + 3, y - 1, 1.2, '#e3d9b2') })).join('') +
    body(leafD(32, 60, 16, 42, 7), '#6cb24a') + body(leafD(32, 60, 48, 42, 7), '#6cb24a') + hl(27, 17, 3.4, 1.8),
  celeriac: () =>
    stem('M28 20 L25 6', '#7cb342', 3) + stem('M33 19 L33 4', '#8bc34a', 3) + stem('M38 20 L42 7', '#7cb342', 3) +
    line('M24 48 L19 56 M30 51 L28 60 M37 51 L39 60 M42 47 L48 54', '#8a7a5a', 1.6) +
    body('M20 30 C18 20 29 16 34 18 C42 14 49 22 46 30 C51 40 44 50 34 50 C24 52 15 44 20 30Z', '#dcc9a0', {
      over: line('M24 36 C26 37 28 37 29 35 M36 42 C38 43 40 42 41 40 M33 26 C35 27 37 26 38 24', '#a8916a', 1.2),
    }) + hl(26, 26, 4, 2.2),
  chard: () =>
    body(wavyLeafD(34, 44, 50, 6, 10, 4, 1.6), '#3f8a3c') + stem('M36 60 C36 52 40 40 46 18', '#f2c230', 3.2) +
    body(wavyLeafD(30, 44, 16, 4, 11, 4, 1.8), '#2f7d35', { inner: line('M30 44 C28 34 24 22 18 8', '#c62a4a', 1.4) + line('M26 32 L20 30 M24 24 L30 20 M25 38 L33 34', '#c62a4a', 1.1) }) +
    stem('M28 60 C28 52 26 44 22 22', '#c62a4a', 3.4),
  chicory: () =>
    body('M32 6 C42 14 45 34 41 50 C39 58 25 58 23 50 C19 34 22 14 32 6Z', '#f4f0d2', {
      shadow: '#d6cfa0',
      over: `<path d="M32 4 C39 9 42 16 42 22 C37 19 27 19 22 22 C22 16 25 9 32 4Z" fill="#d7e05a"/>` +
        line('M32 22 L32 54', '#cfc89a', 1.3) + line('M24 24 C28 34 28 46 26 54', '#cfc89a', 1.3) + line('M40 24 C36 34 36 46 38 54', '#cfc89a', 1.3),
    }) + hl(27, 30, 1.8, 7, 0, 0.7),
  courgette: () =>
    g('rotate(-35 32 32)',
      body(capsule(10, 52, 32, 8.5), '#3f7d3a', { inner: line('M12 29 H50 M12 35 H50', '#7cb56a', 1.4, 0.8) + dot(20, 31, 0.9, '#a5d48f') + dot(34, 33, 0.9, '#a5d48f') + dot(44, 30, 0.9, '#a5d48f') }) +
      body('M58 29 L64 28 L64 36 L58 35Z', '#8f9a4a', { dx: 0, dy: -1 }) + hl(24, 27, 10, 1.6, 0)),
  cucumber: () =>
    g('rotate(-28 32 32)',
      body('M6 32 C6 24 14 23 22 23 L44 24 C54 24 58 28 58 32 C58 37 54 40 44 40 L22 41 C14 41 6 40 6 32Z', '#4b8a35', {
        inner: [14, 22, 30, 38, 46, 52].map((x, i) => dot(x, i % 2 ? 29 : 35, 1.2, '#9ccc65')).join('') + line('M10 31 H54', '#6aa84f', 1.2, 0.7),
      }) + hl(26, 27, 10, 1.5, 0)),
  eggplant: () =>
    body('M23 21 C31 17 37 22 41 30 C49 42 51 56 39 58 C27 60 20 51 20 41 C20 33 19 26 23 21Z', '#5b2a86') +
    body('M18 19 C22 13 30 13 34 17 C32 22 30 25 26 26 C24 23 20 22 18 19Z', '#4f8f3a') +
    stem('M24 16 C22 11 20 8 17 6', '#5f7f30', 3) + hl(29, 36, 2.6, 9, -20, 0.55),
  fennel: () =>
    line('M22 14 C20 10 17 8 14 8 M22 14 C22 9 24 6 26 4 M32 12 C30 7 31 4 33 2 M32 12 C35 8 38 6 41 6 M42 14 C44 10 47 8 50 9 M42 14 C42 9 41 6 39 4', '#3f8f3a', 1.8) +
    body('M25 30 L21 13 L25 12 L30 30Z', '#a5cf6a', { dx: -1, dy: 0 }) + body('M30 30 L30 10 L34 10 L34 30Z', '#b5d97a', { dx: -1, dy: 0 }) + body('M34 30 L39 12 L43 13 L39 30Z', '#a5cf6a', { dx: -1, dy: 0 }) +
    body('M18 44 C16 34 23 28 28 26 L36 26 C41 28 48 34 46 44 C44 54 38 57 32 57 C26 57 20 54 18 44Z', '#eef3d6', {
      shadow: '#c9d3a2',
      over: line('M26 30 C22 38 24 50 30 56 M38 30 C42 38 40 50 34 56', '#bfcf96', 1.4),
    }) + hl(26, 38, 2.4, 5, 10),
  'green-beans': () =>
    [[-28, 0], [-14, 2], [0, 0], [14, -2]].map(([rot, dy]) =>
      g(`rotate(${rot} 32 32) translate(0 ${dy})`, body('M30 6 C34 6 35 10 35 16 L35 52 C35 58 33 60 31 60 C29 58 29 56 29 52 L29 12 C29 9 29 7 30 6Z', '#6ab04c', { dx: -1.2, dy: 0, inner: [18, 28, 38, 48].map((y) => dot(32, y, 1.4, '#8fd46a')).join('') }) + stem('M30 6 C30 3 28 2 26 2', '#5a8f3a', 1.4)),
    ).join(''),
  'jerusalem-artichoke': () => {
    const tuber = (d: string) => body(d, '#c99a6f', { over: line('M20 32 C22 33 24 33 25 31 M34 30 C36 31 38 31 39 29 M28 40 C30 41 32 41 33 39', '#9b6f48', 1.1) })
    return tuber('M10 34 C8 26 16 22 20 25 C22 19 31 19 33 23 C39 21 45 25 43 31 C49 35 45 43 39 43 C37 49 27 49 25 45 C17 47 10 42 10 34Z') +
      g('translate(16 14)', tuber('M14 34 C12 28 18 26 22 28 C26 24 34 26 34 32 C38 36 34 42 28 42 C24 46 16 44 14 34Z')) +
      hl(18, 27, 3, 1.8)
  },
  kale: () =>
    body(wavyLeafD(32, 60, 14, 6, 11, 7, 2.4), '#2f6f3a', { inner: line('M32 60 C28 42 22 22 15 8', '#7fae7a', 1.4) }) +
    body(wavyLeafD(32, 60, 50, 8, 11, 7, 2.4), '#2a6234', { inner: line('M32 60 C36 42 42 24 49 10', '#7fae7a', 1.4) }) +
    body(wavyLeafD(32, 60, 32, 4, 9, 7, 2.2), '#3b8045', { inner: line('M32 60 L32 8', '#8fc08a', 1.5) + line('M32 40 L24 34 M32 32 L40 26 M32 24 L26 18 M32 48 L39 43', '#8fc08a', 1.1) }),
  leek: () =>
    g('translate(32 33) rotate(-38) scale(.8) translate(-32 -32)',
      line('M3 29 L0 25 M3 32 L-1 32 M3 35 L0 39', '#cbbf9c', 1.4) +
      body(leafD(36, 30, 66, 14, 4.5), '#2f7a3a') + body(leafD(36, 34, 66, 50, 4.5), '#2f7a3a') + body(leafD(36, 32, 68, 32, 4.5), '#3a8a44') +
      body('M4 27 C4 26 5 26 6 26 L40 26 L40 38 L6 38 C5 38 4 38 4 37 Z', '#f6f2e2', {
        shadow: '#d8d0b4',
        over: `<path d="M24 20 H44 V44 H24 Z" fill="#a8d06e"/><path d="M18 20 H26 V44 H18 Z" fill="#d5e8a8"/>` + line('M8 30 H38 M8 34 H38', '#c7bd98', 1, 0.6),
      }) + hl(16, 29, 8, 1.3, 0, 0.8)),
  lettuce: () =>
    body(wavyCircleD(32, 36, 23, 11, 2.2), '#6fae3d') +
    body(wavyCircleD(32, 37, 16, 9, 2), '#9ccc55', { inner: line('M32 53 C31 44 31 34 33 24 M32 53 C37 46 42 42 46 38 M32 53 C27 46 22 42 18 38', '#c5e39a', 1.4) }) +
    body(wavyCircleD(32, 40, 8, 7, 1.4), '#c5e48a') + hl(24, 26, 4, 2),
  'new-potatoes': () => {
    const pot = (x: number, y: number, rx: number, ry: number, rot: number) =>
      g(`rotate(${rot} ${x} ${y})`, body(E(x, y, rx, ry), '#dcb878', { inner: dot(x - rx * 0.4, y - 1, 1, '#9b7a42') + dot(x + rx * 0.3, y + ry * 0.3, 1, '#9b7a42') + dot(x + 1, y - ry * 0.5, 0.9, '#9b7a42') }) + hl(x - rx * 0.4, y - ry * 0.45, rx * 0.25, ry * 0.15, 0))
    return pot(22, 26, 12, 9, -20) + pot(44, 30, 11, 8.5, 25) + pot(30, 46, 13, 10, 5)
  },
  parsnip: () =>
    body(leafD(28, 16, 18, 3, 4), '#6cb24a') + body(leafD(34, 16, 46, 3, 4), '#6cb24a') +
    root('M20 18 C28 12 44 13 44 21 C44 28 36 42 31 58 C30 61 28 61 28 58 C25 44 16 27 20 18Z', '#efe2bb', 'M23 26 L28 26 M35 31 L40 30 M27 38 L31 38 M30 48 L33 48') +
    hl(26, 22, 2, 5, 10),
  peas: () =>
    body('M5 40 C15 22 44 17 59 23 C52 41 22 49 5 40Z', '#6aa83e') +
    body('M10 39 C18 28 42 23 54 26 C48 36 24 43 10 39Z', '#c5e59a', { dx: 0, dy: -1 }) +
    [[17, 36], [25, 33], [33, 31], [41, 29], [49, 28]].map(([x, y]) => body(C(x, y, 4.6), '#7fd04a', { dx: -1, dy: -1.2, sw: 1.6 }) + dot(x - 1.5, y - 1.6, 1.2, '#fff', 0.7)).join('') +
    stem('M59 23 C61 20 62 17 61 14', '#5a8f3a', 1.6),
  'bell-pepper': () =>
    body('M32 20 C40 16 50 18 52 28 C54 40 50 52 44 56 C40 58 36 56 32 58 C28 56 24 58 20 56 C14 52 10 40 12 28 C14 18 24 16 32 20Z', '#e2342d', {
      over: line('M24 24 C22 34 22 46 24 55 M40 24 C42 34 42 46 40 55', '#a81f1a', 1.5),
    }) +
    body('M24 21 C27 17 37 17 40 21 C37 24 27 24 24 21Z', '#3f8f3a') + stem('M32 19 C32 13 34 9 38 7', '#3f7f30', 3.2) +
    hl(19, 32, 2.4, 7, 10),
  pumpkin: () =>
    stem('M32 18 C32 12 34 8 38 6', '#6b5a2e', 4.5) +
    body(E(19, 39, 13, 17), '#e8741c') + body(E(45, 39, 13, 17), '#e8741c') + body(E(32, 39, 12, 19), '#f58a24') +
    line('M38 10 C44 6 50 10 46 14', '#4f8f3a', 1.6) + hl(28, 30, 2.4, 6, 0),
  radish: () =>
    stem('M30 24 C28 16 24 12 20 10', '#5b9e3c', 2) + stem('M34 24 C36 16 40 12 44 10', '#5b9e3c', 2) +
    body(leafD(28, 16, 14, 4, 6), '#4f9a3a') + body(leafD(36, 16, 50, 4, 6), '#4f9a3a') +
    body(C(32, 37, 14), '#e2344f', { over: `<path d="M18 42 C24 47 40 47 46 42 L46 52 L18 52Z" fill="#f6e6ea"/>` }) +
    stem('M32 51 C32 55 31 58 29 61', '#f2e4e6', 1.6) + hl(26, 31, 3.4, 2),
  rhubarb: () =>
    body(wavyLeafD(30, 26, 14, 4, 12, 5, 1.8), '#3f8f3a', { inner: line('M30 26 L18 8', '#6ab04c', 1.4) }) +
    body(wavyLeafD(34, 26, 50, 4, 12, 5, 1.8), '#4a9a40', { inner: line('M34 26 L47 8', '#6ab04c', 1.4) }) +
    [[-12, '#c62845'], [12, '#d33a55'], [0, '#e0506a']].map(([rot, c]) =>
      g(`rotate(${rot} 32 60)`, body('M29 60 L29 24 C29 21 35 21 35 24 L35 60 Z', c as string, { dx: -1.2, dy: 0, over: `<path d="M28 20 H36 V32 H28Z" fill="#9fbf4a" opacity=".6"/>` + line('M32 30 L32 58', '#f08aa0', 1, 0.7) }))).join(''),
  salsify: () =>
    g('translate(32 34) rotate(-30) scale(.82) translate(-32 -30)',
      body(leafD(28, 10, 22, -8, 2.4), '#7a9a6a') + body(leafD(30, 10, 34, -10, 2.4), '#8aaa7a') +
      root('M25 10 C27 8 31 8 32 10 L31 60 C31 63 28 63 28 60 Z', '#5d4037', 'M27 20 L30 20 M27 32 L30 32 M28 44 L31 44') +
      root('M35 12 C37 10 41 10 42 12 L40 58 C40 61 37 61 37 58 Z', '#6d4c41', 'M36 24 L40 24 M37 36 L40 36 M37 48 L40 48')),
  spinach: () =>
    [[14, 14, '#2e7d32'], [50, 14, '#2e7d32'], [32, 6, '#388e3c']].map(([x, y, c]) =>
      stem(`M32 60 C32 52 ${(32 + (x as number)) / 2} 44 ${(32 + (x as number)) / 2} 38`, '#8bc34a', 2) +
      body(`M${(32 + (x as number)) / 2} 40 C${(x as number) - 10} 36 ${(x as number) - 8} ${(y as number)} ${x} ${y} C${(x as number) + 8} ${(y as number)} ${(x as number) + 10} 36 ${(32 + (x as number)) / 2} 40Z`, c as string, {
        inner: line(`M${(32 + (x as number)) / 2} 40 L${x} ${(y as number) + 4}`, '#6fb86a', 1.3),
      })).join('') + hl(30, 14, 2, 3.6, 0, 0.5),
  'sweet-corn': () =>
    g('rotate(28 32 32)',
      body(leafD(32, 62, 16, 16, 8), '#7cb342') + body(leafD(32, 62, 48, 16, 8), '#6aa83a') +
      body(E(32, 30, 10, 24), '#f7c831', {
        inner: Array.from({ length: 9 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${f(23.5 + c * 4.6)}" y="${f(7 + r * 5.2)}" width="3.6" height="4.2" rx="1.4" fill="#ffe17a" stroke="#d9a516" stroke-width=".6"/>`).join('')).join(''),
      }) +
      body(leafD(32, 62, 22, 28, 6), '#8bc34a') + body(leafD(32, 62, 43, 30, 6), '#7cb342')),
  tomato: () =>
    body(E(32, 38, 21, 18), '#e33a2c', { over: line('M22 26 C24 34 24 44 22 52 M42 26 C40 34 40 44 42 52', '#b9261c', 1.1, 0.6) }) +
    body('M32 19 L36 24 L44 22 L38 27 L42 33 L33 29 L26 33 L28 27 L20 22 L28 24 Z', '#3f8f3a', { dx: -0.8, dy: -0.8, sw: 1.6 }) +
    stem('M32 22 L32 14', '#4f7f30', 2.6) + hl(22, 30, 4.4, 2.6),
  turnip: () =>
    body(leafD(28, 18, 16, 3, 5), '#4f9a3a') + body(leafD(36, 18, 48, 3, 5), '#5aa845') +
    body('M32 18 C47 18 53 31 48 43 C45 50 38 52 33 54 C28 52 21 50 17 43 C11 31 18 18 32 18Z', '#f4efe2', {
      shadow: '#d8cfb8',
      over: `<path d="M10 14 H54 V33 C44 37 22 37 10 33 Z" fill="#9b4b9a"/><path d="M10 14 H54 V25 C44 29 22 29 10 25 Z" fill="#7d3a85"/>`,
    }) + stem('M33 54 C33 58 32 61 30 63', '#e8e2d2', 1.6) + hl(24, 27, 4, 2.2, -30, 0.5),
  'wild-garlic': () =>
    body(leafD(30, 60, 10, 14, 7), '#3e9a45') + body(leafD(34, 60, 54, 14, 7), '#3e9a45') + body(leafD(32, 60, 30, 8, 7), '#4caf50') +
    stem('M36 60 C38 44 42 30 44 20', '#7fb36a', 1.6) +
    [[44, 12], [38, 15], [50, 15], [41, 20], [48, 20], [44, 17]].map(([x, y]) =>
      `<path d="M${x} ${y - 3.6}L${x + 1} ${y - 1}L${x + 3.6} ${y}L${x + 1} ${y + 1}L${x} ${y + 3.6}L${x - 1} ${y + 1}L${x - 3.6} ${y}L${x - 1} ${y - 1}Z" fill="#fff" stroke="${OUT}" stroke-width="1"/>` + dot(x, y, 0.9, '#e8d84a')).join(''),

  // ===== mushrooms =====
  chanterelle: () => {
    const shroom = (t: string, c: string) => g(t,
      body('M14 22 C20 15 44 15 50 22 C49 27 41 31 36 35 L34 54 C34 58 30 58 30 54 L28 35 C23 31 15 27 14 22Z', c, {
        over: line('M20 25 C25 29 28 33 30 40 M44 25 C39 29 36 33 34 40 M32 24 L32 44 M26 24 C28 30 30 34 31 40 M38 24 C36 30 34 34 33 40', dark(c, 0.3), 1.1),
      }) + `<path d="M15 22 C22 18 42 18 49 22 C42 25 22 25 15 22Z" fill="${light(c, 0.25)}" stroke="${OUT}" stroke-width="1.4"/>`)
    return shroom('translate(-6 4) scale(.8)', '#f0a21c') + shroom('translate(10 4)', '#f6b12a')
  },
  porcini: () =>
    body('M19 33 C14 46 18 59 32 59 C46 59 50 46 45 33Z', '#f0e3c4', {
      shadow: '#cdb98e',
      over: line('M22 42 L26 46 L30 42 L34 46 L38 42 L42 46 M24 50 L28 54 L32 50 L36 54 L40 50', '#d4c29a', 1, 0.8),
    }) +
    body('M8 33 C8 14 56 14 56 33 C56 38 8 38 8 33Z', '#8d5524', { over: `<path d="M8 33 C20 37 44 37 56 33 L56 40 L8 40Z" fill="#f2e2b0"/>` }) +
    hl(22, 22, 7, 3, -20, 0.5),
  morel: () =>
    body('M22 40 L24 56 C24 60 40 60 40 56 L42 40Z', '#efe2c0', { shadow: '#c9b78a' }) +
    body('M32 5 C43 10 47 24 45 41 L19 41 C17 24 21 10 32 5Z', '#b08a62', {
      over: [[28, 14], [36, 14], [24, 22], [32, 21], [40, 22], [22, 30], [30, 29], [38, 29], [44, 31], [26, 37], [34, 37], [42, 37], [32, 9]].map(([x, y]) =>
        `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="3.4" fill="#5d3a22"/>`).join(''),
    }) + hl(25, 16, 1.6, 4, 15, 0.5),

  // ===== fruits =====
  apple: () =>
    body('M32 20 C24 12 9 16 9 32 C9 48 21 59 32 55 C43 59 55 48 55 32 C55 16 40 12 32 20Z', '#e0302f', {
      over: `<path d="M40 20 C48 22 52 30 52 36 C46 30 42 26 40 20Z" fill="#f05a3a" opacity=".6"/>`,
    }) + stem('M32 21 C32 15 33 11 35 8', '#6b4423', 2.6) + leaf(35, 13, 49, 7, 4, '#4caf50') + hl(19, 28, 3, 6, 20),
  pear: () =>
    body('M32 9 C39 9 38 19 41 24 C47 30 53 38 51 48 C49 58 15 58 13 48 C11 38 17 30 23 24 C26 19 25 9 32 9Z', '#c3cc3a', {
      over: `<path d="M40 38 C46 40 48 46 46 52 C42 50 40 44 40 38Z" fill="#e0a43a" opacity=".55"/>` + dot(24, 40, 0.8, '#8a8f2a') + dot(30, 48, 0.8, '#8a8f2a') + dot(38, 44, 0.8, '#8a8f2a'),
    }) + stem('M32 10 C32 6 34 4 36 3', '#6b4423', 2.4) + leaf(34, 8, 46, 6, 3.4) + hl(21, 40, 2.6, 6, 10),
  apricot: () =>
    roundFruit('#f7a136', 18, 38) +
    `<ellipse cx="40" cy="44" rx="8" ry="6" fill="#e2552a" opacity=".45"/>` +
    line('M32 21 C27 30 27 46 32 56', '#c9741c', 1.4) + leaf(33, 21, 47, 14, 4) + stem('M32 21 L31 16', '#6b4423', 2),
  blackberry: () =>
    leaf(30, 14, 16, 6, 4, '#4caf50') + leaf(34, 14, 48, 6, 4, '#4caf50') +
    [[26, 22], [32, 21], [38, 22], [23, 29], [29, 28], [35, 28], [41, 29], [24, 36], [30, 35], [36, 35], [42, 36], [27, 42], [33, 42], [39, 42], [30, 48], [36, 48], [33, 53]]
      .map(([x, y]) => berry(x, y, 4.4, '#3b1d4f')).join(''),
  blueberry: () => {
    const b = (x: number, y: number, r: number) =>
      body(C(x, y, r), '#3f51b5', { over: `<circle cx="${x - 2}" cy="${y - 2}" r="${r * 0.8}" fill="#9fa8da" opacity=".35"/>` }) +
      `<path d="M${x - 3} ${y - r + 3}L${x} ${y - r + 5}L${x + 3} ${y - r + 3}L${x + 1.5} ${y - r + 6.5}L${x - 1.5} ${y - r + 6.5}Z" fill="#263173" stroke="${OUT}" stroke-width=".9"/>` + hl(x - r * 0.45, y - r * 0.1, 1.6, 2.6, 20)
    return b(22, 40, 12) + b(44, 38, 11) + b(32, 22, 11)
  },
  cherry: () =>
    stem('M20 40 C22 26 28 14 36 8', '#5a7f2a', 2) + stem('M44 42 C42 28 40 16 36 8', '#5a7f2a', 2) +
    leaf(36, 8, 52, 10, 4) + body(C(20, 46, 11), '#c8102e') + body(C(44, 48, 11), '#c8102e') + hl(39, 43, 2.6, 1.6) + hl(15, 41, 2.6, 1.6),
  fig: () =>
    body('M26 6 C28 12 30 15 35 20 C45 28 45 46 34 51 C29 54 25 54 20 51 C9 45 9 28 19 20 C23 15 25 12 26 6Z', '#6a2655') + stem('M26 7 L26 3', '#5a6f2a', 2.4) + hl(17, 30, 2, 6, 10, 0.45) +
    body('M38 30 C50 30 58 40 58 48 C58 56 50 61 44 61 C36 61 30 56 30 48 C30 40 34 30 38 30Z', '#7a8f3a', {
      over: `<path d="M38 33 C48 34 55 41 55 48 C55 55 49 58 44 58 C37 58 33 54 33 48 C33 41 35 34 38 33Z" fill="#f0e2c0"/><path d="M40 37 C48 39 52 44 52 49 C52 54 48 56 44 56 C39 56 36 53 36 49 C36 43 38 38 40 37Z" fill="#d6345a"/>` +
        [[41, 44], [45, 48], [42, 51], [47, 52], [44, 41], [39, 48]].map(([x, y]) => dot(x, y, 0.8, '#f6d36a')).join(''),
    }),
  grapes: () =>
    stem('M32 14 C32 8 34 5 37 3', '#6b4423', 2.4) + leaf(34, 9, 52, 6, 5) +
    [[22, 20], [32, 19], [42, 20], [17, 29], [27, 28], [37, 28], [47, 29], [22, 37], [32, 37], [42, 37], [27, 45], [37, 45], [32, 53]]
      .map(([x, y]) => berry(x, y, 6, '#6b2d8a')).join(''),
  kiwi: () =>
    body(E(24, 28, 17, 14), '#8a6a3c', { over: [[16, 24], [22, 20], [30, 22], [20, 32], [28, 30], [34, 28]].map(([x, y]) => line(`M${x} ${y} l1.5 -1`, '#5d4422', 1)).join('') }) +
    body(C(40, 42, 17), '#7a5a30', {
      over: `<circle cx="40" cy="42" r="14" fill="#8cc63f"/><circle cx="40" cy="42" r="6" fill="#f3f6d0"/>` +
        Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<ellipse cx="${f(40 + 8.5 * Math.cos(a))}" cy="${f(42 + 8.5 * Math.sin(a))}" rx="1.4" ry=".8" transform="rotate(${f((a * 180) / Math.PI)} ${f(40 + 8.5 * Math.cos(a))} ${f(42 + 8.5 * Math.sin(a))})" fill="${OUT}"/>` }).join('') +
        Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return line(`M${f(40 + 6 * Math.cos(a))} ${f(42 + 6 * Math.sin(a))}L${f(40 + 13 * Math.cos(a))} ${f(42 + 13 * Math.sin(a))}`, '#c5e48a', 0.8, 0.8) }).join(''),
      dx: 0, dy: 0,
    }),
  clementine: () =>
    leaf(30, 18, 14, 10, 5) + leaf(34, 18, 50, 9, 5) +
    body(E(22, 42, 15, 13), '#f7891f', { over: dot(16, 38, 0.8, '#d66a0c') + dot(24, 48, 0.8, '#d66a0c') }) + hl(16, 37, 3, 1.8) +
    body(E(42, 36, 15, 13), '#fb951f', { over: dot(46, 32, 0.8, '#d66a0c') + dot(40, 42, 0.8, '#d66a0c') }) + hl(36, 31, 3, 1.8) +
    stem('M42 23 L42 19', '#5a6f2a', 2),
  orange: () =>
    body(C(28, 32, 20), '#f88b14', { over: [[20, 26], [34, 22], [28, 40], [38, 34], [18, 36]].map(([x, y]) => dot(x, y, 0.9, '#d66a0c')).join('') }) +
    leaf(30, 12, 46, 6, 5) + hl(20, 23, 4, 2.4) +
    body('M32 60 A15 15 0 0 1 62 60 Z', '#f88b14', {
      over: `<path d="M35 60 A12 12 0 0 1 59 60 Z" fill="#ffb347"/>` + line('M47 60 L37 52 M47 60 L42 48 M47 60 L52 48 M47 60 L57 52', '#ffe0a8', 1.2),
      dx: 0, dy: 0,
    }),
  'blood-orange': () =>
    body(C(32, 32, 24), '#ef6c00', {
      over: `<circle cx="32" cy="32" r="21" fill="#fff1dc"/><circle cx="32" cy="32" r="19" fill="#b71c2c"/>` +
        Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return line(`M32 32L${f(32 + 19 * Math.cos(a))} ${f(32 + 19 * Math.sin(a))}`, '#ffd6c8', 1.4) }).join('') +
        `<circle cx="32" cy="32" r="3" fill="#ffd6c8"/><path d="M14 24 A19 19 0 0 1 32 13 L32 32Z" fill="#e2384a" opacity=".6"/>`,
      dx: 0, dy: 0,
    }),
  lemon: () =>
    body('M7 34 C7 30 11 28 13 26 C19 15 45 15 51 26 C53 28 57 30 57 34 C57 38 53 40 51 42 C45 53 19 53 13 42 C11 40 7 38 7 34Z', '#fbd52b', {
      over: [[22, 28], [34, 24], [42, 36], [26, 40]].map(([x, y]) => dot(x, y, 0.9, '#e0b20a')).join(''),
    }) + leaf(36, 19, 50, 8, 4.5) + hl(22, 26, 6, 2.4, -12),
  melon: () =>
    body(C(28, 32, 21), '#d7c48a', {
      over: line('M10 22 C22 30 34 30 46 20 M8 34 C22 40 36 40 49 32 M12 46 C24 50 36 50 46 44 M22 12 C18 24 18 40 22 52 M36 12 C40 24 40 40 36 52', '#a8956a', 1.3, 0.9),
    }) + hl(20, 22, 4, 2.4, -30, 0.45) +
    body('M30 46 L60 46 C60 56 52 62 45 62 C38 62 30 56 30 46Z', '#9caa5a', {
      over: `<path d="M32 46 L58 46 C58 54 52 59 45 59 C38 59 32 54 32 46Z" fill="#ffa53a"/>` + [[40, 50], [45, 51], [50, 50]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry=".9" fill="#f6e1b0"/>`).join(''),
      dx: 0, dy: 0,
    }),
  watermelon: () =>
    body('M4 22 A28 28 0 0 0 60 22 Z', '#2e8b3e', {
      over: `<path d="M7 22 A25 25 0 0 0 57 22 Z" fill="#d9f0c0"/><path d="M10 22 A22 22 0 0 0 54 22 Z" fill="#ef3b4f"/>` +
        [[20, 30], [32, 34], [44, 30], [26, 38], [38, 38], [32, 26]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2.2" fill="${OUT}"/>`).join(''),
      dx: 0, dy: 0,
    }) + `<rect x="4" y="20" width="56" height="2.4" fill="#ff6b7a" opacity=".7"/>`,
  peach: () =>
    roundFruit('#ffae7a', 20, 38) +
    `<path d="M32 18 C44 20 52 30 50 44 C44 34 38 28 32 18Z" fill="#e8504a" opacity=".55"/>` +
    line('M32 19 C26 30 26 46 32 57', '#d0603a', 1.5) + leaf(33, 18, 48, 9, 5) + leaf(31, 18, 18, 8, 4, '#5aa845'),
  plum: () =>
    body(E(32, 36, 17, 20), '#5c2d86', { over: `<ellipse cx="29" cy="34" rx="12" ry="16" fill="#b39ddb" opacity=".25"/>` + line('M33 16 C28 28 28 44 32 56', '#3a1a5a', 1.4) }) +
    stem('M33 17 C33 12 35 9 37 7', '#6b4423', 2.2) + hl(24, 28, 2.6, 6, 10, 0.5),
  mirabelle: () =>
    stem('M20 30 C22 20 28 12 32 8', '#6b4423', 1.6) + stem('M44 30 C42 20 36 12 32 8', '#6b4423', 1.6) + stem('M32 40 L32 8', '#6b4423', 1.6) +
    leaf(32, 8, 46, 4, 3.6) +
    [[20, 40, 10], [44, 40, 10], [32, 48, 10]].map(([x, y, r]) =>
      body(C(x, y, r), '#f4c430', { over: dot(x + 3, y - 2, 1.1, '#e0632a', 0.8) + dot(x + 5, y + 2, 0.9, '#e0632a', 0.8) + dot(x + 1, y + 4, 0.8, '#e0632a', 0.8) }) + hl(x - 4, y - 4, 2.4, 1.4)).join(''),
  quince: () =>
    body('M32 12 C40 12 44 18 46 24 C54 30 54 46 46 52 C40 58 24 58 18 52 C10 46 10 30 18 24 C20 18 24 12 32 12Z', '#efd339', {
      over: `<path d="M18 24 C14 32 14 40 18 46 M46 24 C50 32 50 40 46 46" fill="none" stroke="#c9a816" stroke-width="1.3"/>`,
    }) +
    `<circle cx="32" cy="55" r="3" fill="#7a5a30" stroke="${OUT}" stroke-width="1.2"/>` +
    stem('M32 13 L33 7', '#6b4423', 2.4) + leaf(33, 9, 48, 4, 4.4, '#7aa84a') + hl(22, 30, 2.6, 6, 10, 0.55),
  raspberry: () =>
    [[24, 22], [32, 20], [40, 22], [21, 30], [28, 29], [36, 29], [43, 30], [22, 38], [29, 37], [36, 37], [42, 38], [25, 45], [32, 45], [39, 45], [28, 52], [36, 52]]
      .map(([x, y]) => berry(x, y, 4.6, '#e0245e')).join('') +
    body('M22 16 L28 12 L32 15 L36 12 L42 16 L36 18 L32 17 L28 18 Z', '#5a9a3a', { dx: -0.6, dy: -0.6, sw: 1.4 }),
  redcurrant: () =>
    stem('M12 10 C24 14 34 24 42 44', '#6b8a2a', 1.8) + leaf(12, 10, 22, 2, 4.2) +
    [[18, 18, 5], [25, 23, 5.5], [31, 30, 6], [36, 38, 6], [40, 47, 6.5], [30, 44, 5.5], [24, 34, 5]].map(([x, y, r]) =>
      body(C(x, y, r), '#e0182d', { over: `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#ff6070" opacity=".4"/>` }) + dot(x - r * 0.35, y - r * 0.35, r * 0.25, '#fff', 0.85)).join(''),
  strawberry: () =>
    body('M32 58 C20 50 12 38 14 28 C16 20 24 18 32 21 C40 18 48 20 50 28 C52 38 44 50 32 58Z', '#e8263a', {
      over: [[22, 28], [30, 28], [38, 28], [44, 31], [20, 36], [27, 36], [35, 36], [42, 38], [24, 44], [32, 44], [39, 45], [28, 51], [35, 51]]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".9" ry="1.4" fill="#ffd84a"/>`).join(''),
    }) +
    body('M32 22 L24 14 L30 17 L32 10 L34 17 L40 14 L36 21 L44 22 L34 24 L32 26 L30 24 L20 22 Z', '#3f9a3a', { dx: -0.6, dy: -0.6, sw: 1.4 }) + hl(21, 30, 2, 4.6, 20, 0.5),
  pomegranate: () =>
    body('M26 14 L28 8 L30 13 L32 7 L34 13 L36 8 L38 14 Z', '#a0182a', { dx: 0, dy: -1, sw: 1.6 }) +
    body(C(32, 36, 22), '#c81e32', { over: `<path d="M44 20 C54 28 56 44 48 54 C50 42 48 30 44 20Z" fill="#8f1020" opacity=".55"/>` }) +
    hl(22, 26, 5, 3, -30, 0.55),
  persimmon: () =>
    body(E(32, 38, 22, 18), '#fb8c00', { over: `<path d="M12 40 C20 54 44 54 52 40 C50 50 42 56 32 56 C22 56 14 50 12 40Z" fill="#e0610c" opacity=".6"/>` }) +
    body('M32 22 L42 16 L40 24 L50 26 L40 29 L32 31 L24 29 L14 26 L24 24 L22 16 Z', '#6b7a32', { dx: -0.8, dy: -0.8, sw: 1.6 }) +
    stem('M32 22 L32 16', '#5a4a2a', 3) + hl(20, 32, 4, 2.4),

  // ===== herbs =====
  basil: () =>
    stem('M32 62 L32 12', '#5a9a3a', 2.4) +
    leaf(32, 50, 12, 42, 7, '#3f9a3a') + leaf(32, 50, 52, 42, 7, '#3f9a3a') +
    leaf(32, 34, 14, 24, 6.5, '#4caf50') + leaf(32, 34, 50, 24, 6.5, '#4caf50') +
    leaf(32, 18, 24, 5, 5, '#5fbf52') + leaf(32, 18, 40, 5, 5, '#5fbf52') +
    hl(20, 41, 3, 1.4, -15, 0.6) + hl(22, 24, 3, 1.3, -25, 0.6),
  elderflower: () =>
    leaf(30, 52, 10, 46, 5, '#4f8f3a') + leaf(34, 52, 54, 46, 5, '#4f8f3a') +
    line('M32 62 L32 40 M32 40 L18 26 M32 40 L26 22 M32 40 L38 22 M32 40 L46 26 M32 40 L32 20', '#7a9a4a', 1.6) +
    [[18, 26], [26, 22], [38, 22], [46, 26], [32, 20], [22, 18], [42, 18], [30, 14], [36, 13], [14, 20], [50, 20], [24, 28], [40, 28], [32, 26]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fffbe8" stroke="${OUT}" stroke-width="1"/>` + dot(x, y, 0.9, '#f2d24a')).join(''),

  // ===== nuts =====
  chestnut: () => {
    const nut = (t: string) => g(t,
      body('M32 10 C36 16 48 24 50 38 C52 52 42 56 32 56 C22 56 12 52 14 38 C16 24 28 16 32 10Z', '#6d3b1f', {
        over: `<path d="M8 46 H56 V60 H8Z" fill="#d9bc8f"/>` + line('M8 46 H56', '#a8875a', 1),
      }) + `<path d="M30 10 L32 5 L34 10Z" fill="#d9bc8f" stroke="${OUT}" stroke-width="1.2"/>` + hl(24, 30, 2.6, 7, 20, 0.6))
    return nut('translate(-8 6) scale(.78)') + nut('translate(12 8) scale(.85)')
  },
  walnut: () =>
    body(E(32, 34, 21, 23), '#c8a26b', {
      over: line('M32 11 L32 57', '#8a6a3a', 2) +
        line('M18 22 C22 26 20 30 24 34 C20 38 22 44 18 48 M46 22 C42 26 44 30 40 34 C44 38 42 44 46 48 M26 16 C28 22 26 26 28 30 M38 16 C36 22 38 26 36 30 M25 40 C27 44 25 48 27 52 M39 40 C37 44 39 48 37 52', '#9b7a48', 1.3),
    }) + hl(22, 20, 3, 1.8, -30, 0.5),
  hazelnut: () => {
    const nut = (t: string) => g(t,
      body('M32 18 C44 18 50 30 48 42 C46 52 38 56 32 56 C26 56 18 52 16 42 C14 30 20 18 32 18Z', '#a0582d', {
        over: `<path d="M14 14 H50 V28 C42 31 22 31 14 28Z" fill="#e3c79a"/>` + line('M24 36 C24 44 26 50 28 54 M38 34 C40 42 40 48 38 54', '#7a3f1d', 1.1, 0.8),
      }) + hl(23, 36, 2, 5, 10, 0.55))
    return nut('translate(-8 8) scale(.8)') + nut('translate(14 6) scale(.82)') + leaf(30, 14, 18, 4, 4, '#6aa83a') + leaf(34, 14, 48, 4, 4, '#7ab84a')
  },

  // ===== seafood =====
  mussels: () => {
    const shell = (t: string, open = false) => g(t,
      body('M10 50 C6 40 14 22 28 12 C36 7 44 8 46 14 C48 22 38 40 24 50 C18 54 12 54 10 50Z', '#1f2a3a', {
        over: line('M14 46 C18 36 26 24 38 15 M18 49 C24 40 32 28 42 18', '#4a6a9a', 1.2, 0.8) + (open ? `<path d="M14 46 C14 38 22 26 32 18 C38 15 42 16 42 18 C40 26 30 38 20 46 C17 48 15 48 14 46Z" fill="#ff8a4c"/>` : ''),
      }) + hl(24, 24, 1.6, 6, 40, 0.45))
    return shell('translate(-4 4)') + shell('translate(14 10) scale(.85)', true)
  },
  oysters: () =>
    body('M6 30 C8 18 22 10 34 12 C48 12 58 22 58 32 C58 44 46 50 32 50 C18 50 4 42 6 30Z', '#8d887c', {
      over: line('M10 26 C18 20 30 18 40 18 M8 36 C18 40 40 42 54 36', '#5f5b52', 1.2, 0.7),
    }) +
    body('M12 31 C14 22 24 17 34 18 C46 18 53 25 52 33 C51 41 42 45 32 45 C20 45 11 40 12 31Z', '#ece6da', {
      shadow: '#c9c0ad', over: `<path d="M20 31 C22 25 30 23 36 24 C44 25 46 30 44 35 C41 40 30 40 25 38 C21 36 20 34 20 31Z" fill="#cdb894"/>`,
    }) + `<circle cx="38" cy="30" r="3.4" fill="#fff" stroke="${OUT}" stroke-width="1.1"/>` + dot(37, 29, 1, '#fff'),
  scallops: () =>
    body('M24 52 L22 58 L42 58 L40 52Z', '#ff8a65', { dx: 0, dy: -1 }) +
    body('M32 54 L10 30 C10 10 54 10 54 30 Z', '#ff9a72', {
      over: Array.from({ length: 9 }, (_, i) => { const a = Math.PI + ((i + 1) / 10) * Math.PI; return line(`M32 54L${f(32 + 26 * Math.cos(a))} ${f(30 + 26 * Math.sin(a))}`, '#d9603a', 1.3) }).join(''),
    }) + hl(22, 22, 3, 1.6, -40, 0.6),
  sardines: () =>
    g('translate(2 -6) scale(.92)', fish('#3f6e8c', '#d4dde3', [14, 22, 30, 38].map((x) => dot(x, 30, 1.3, '#26465a')).join(''))) +
    g('translate(6 14) scale(.86)', fish('#4a7fa0', '#dfe7ec', [14, 22, 30, 38].map((x) => dot(x, 30, 1.3, '#26465a')).join(''))),
  mackerel: () =>
    g('translate(32 32) rotate(-12) scale(1.05) translate(-32 -32)', fish('#3f9a93', '#eef3f2', line('M17 23 C19 26 16 28 18 31.5 M21 23 C23 26 20 28 22 31.5 M25 23 C27 26 24 28 26 31.5 M29 23 C31 26 28 28 30 31.5 M33 23 C35 26 32 28 34 31.5 M37 23 C39 26 36 28 38 31.5 M41 23 C43 26 40 28 42 31.5 M45 23 C47 26 44 28 46 31.5', '#0d2426', 1.7), false)),
  herring: () =>
    g('rotate(-8 32 32) translate(0 2)', fish('#3d5566', '#e3ebef', `<path d="M8 33 C20 31 36 31 50 33" stroke="#e8c870" stroke-width="1.4" fill="none" opacity=".8"/>`)) ,
}

function fallback(): string {
  return body(E(32, 40, 26, 10), '#f4efe6') + body(E(32, 38, 18, 6), '#e6ddcc') + line('M22 14 C24 20 20 24 22 30 M32 10 C34 18 30 22 32 30 M42 14 C44 20 40 24 42 30', '#b39d8a', 2)
}

const cache = new Map<string, string>()

/** data: URI of the ingredient illustration (cached) */
export function ingredientIconUri(id: string | null | undefined): string {
  const key = id && ICONS[id] ? id : '__fallback'
  let uri = cache.get(key)
  if (!uri) {
    uid = 0
    const inner = key === '__fallback' ? fallback() : ICONS[key]()
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`
    uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    cache.set(key, uri)
  }
  return uri
}

export const ICON_IDS = Object.keys(ICONS)
