// Seasonal ingredient calendar.
// `t` = months in season for a temperate northern-hemisphere climate (France / Benelux / Germany / UK reference)
// `m` = months for a mediterranean climate (Spain / Italy / Greece reference). Defaults to `t` when omitted.
// Months are 1..12. Southern-hemisphere countries get these shifted by 6 months (see season.ts).
// Sources: common national seasonal produce calendars (e.g. French "calendrier des fruits et légumes de saison",
// Spanish/Italian equivalents). It's intentionally approximate — good enough for a fair weekly duel.

export type Category = 'vegetable' | 'fruit' | 'mushroom' | 'seafood' | 'herb' | 'nut'

export interface Produce {
  id: string
  name: string
  /** French name */
  fr: string
  /** kept as a plain-text fallback; the UI uses the SVG illustrations from icons.ts */
  emoji: string
  category: Category
  t: number[]
  m?: number[]
}

/** Inclusive month range that may wrap around the new year, e.g. r(10, 3) = Oct..Mar */
function r(from: number, to: number): number[] {
  const out: number[] = []
  let mo = from
  for (;;) {
    out.push(mo)
    if (mo === to) return out
    mo = (mo % 12) + 1
  }
}

const ALL = r(1, 12)

export const PRODUCE: Produce[] = [
  // ---------- Vegetables ----------
  { id: 'artichoke', name: 'Artichoke', fr: "Artichaut", emoji: '🌿', category: 'vegetable', t: r(5, 9), m: r(10, 5) },
  { id: 'asparagus', name: 'Asparagus', fr: "Asperges", emoji: '🌱', category: 'vegetable', t: r(4, 6), m: r(3, 5) },
  { id: 'beetroot', name: 'Beetroot', fr: "Betterave", emoji: '🟣', category: 'vegetable', t: r(7, 3), m: r(10, 6) },
  { id: 'black-radish', name: 'Black radish', fr: "Radis noir", emoji: '⚫', category: 'vegetable', t: r(10, 2), m: r(11, 2) },
  { id: 'broccoli', name: 'Broccoli', fr: "Brocoli", emoji: '🥦', category: 'vegetable', t: r(6, 11), m: r(10, 4) },
  { id: 'brussels-sprouts', name: 'Brussels sprouts', fr: "Choux de Bruxelles", emoji: '🥬', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'butternut', name: 'Winter squash (butternut, red kuri…)', fr: "Courge (butternut, potimarron…)", emoji: '🎃', category: 'vegetable', t: r(9, 1), m: r(9, 12) },
  { id: 'cabbage', name: 'Green / savoy cabbage', fr: "Chou vert / chou de Milan", emoji: '🥬', category: 'vegetable', t: r(9, 3), m: r(10, 4) },
  { id: 'red-cabbage', name: 'Red cabbage', fr: "Chou rouge", emoji: '🟣', category: 'vegetable', t: r(9, 3), m: r(10, 3) },
  { id: 'carrot', name: 'Carrot', fr: "Carotte", emoji: '🥕', category: 'vegetable', t: r(5, 3), m: ALL },
  { id: 'cauliflower', name: 'Cauliflower', fr: "Chou-fleur", emoji: '🥦', category: 'vegetable', t: r(9, 4), m: r(10, 4) },
  { id: 'celeriac', name: 'Celeriac', fr: "Céleri-rave", emoji: '🥔', category: 'vegetable', t: r(9, 3), m: r(10, 3) },
  { id: 'chard', name: 'Swiss chard', fr: "Blettes", emoji: '🥬', category: 'vegetable', t: r(5, 11), m: r(9, 5) },
  { id: 'chicory', name: 'Chicory / Belgian endive', fr: "Endive", emoji: '🥬', category: 'vegetable', t: r(10, 4), m: r(10, 3) },
  { id: 'courgette', name: 'Courgette / zucchini', fr: "Courgette", emoji: '🥒', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'cucumber', name: 'Cucumber', fr: "Concombre", emoji: '🥒', category: 'vegetable', t: r(6, 9), m: r(5, 9) },
  { id: 'eggplant', name: 'Eggplant / aubergine', fr: "Aubergine", emoji: '🍆', category: 'vegetable', t: r(7, 9), m: r(6, 10) },
  { id: 'fennel', name: 'Fennel', fr: "Fenouil", emoji: '🌿', category: 'vegetable', t: r(6, 11), m: r(10, 5) },
  { id: 'green-beans', name: 'Green beans', fr: "Haricots verts", emoji: '🫛', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'jerusalem-artichoke', name: 'Jerusalem artichoke', fr: "Topinambour", emoji: '🥔', category: 'vegetable', t: r(10, 3), m: r(11, 3) },
  { id: 'kale', name: 'Kale', fr: "Chou kale", emoji: '🥬', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'leek', name: 'Leek', fr: "Poireau", emoji: '🧅', category: 'vegetable', t: r(9, 4), m: r(10, 4) },
  { id: 'lettuce', name: 'Lettuce', fr: "Laitue", emoji: '🥗', category: 'vegetable', t: r(5, 10), m: r(10, 5) },
  { id: 'new-potatoes', name: 'New potatoes', fr: "Pommes de terre nouvelles", emoji: '🥔', category: 'vegetable', t: r(5, 7), m: r(3, 6) },
  { id: 'parsnip', name: 'Parsnip', fr: "Panais", emoji: '🥕', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'peas', name: 'Fresh peas', fr: "Petits pois", emoji: '🫛', category: 'vegetable', t: r(5, 7), m: r(3, 5) },
  { id: 'bell-pepper', name: 'Bell pepper', fr: "Poivron", emoji: '🫑', category: 'vegetable', t: r(7, 10), m: r(6, 10) },
  { id: 'pumpkin', name: 'Pumpkin', fr: "Potiron", emoji: '🎃', category: 'vegetable', t: r(9, 12), m: r(9, 12) },
  { id: 'radish', name: 'Radish', fr: "Radis", emoji: '🌶️', category: 'vegetable', t: r(4, 7), m: r(2, 6) },
  { id: 'rhubarb', name: 'Rhubarb', fr: "Rhubarbe", emoji: '🌿', category: 'vegetable', t: r(4, 6), m: r(3, 5) },
  { id: 'salsify', name: 'Salsify', fr: "Salsifis", emoji: '🥢', category: 'vegetable', t: r(10, 2), m: r(11, 2) },
  { id: 'spinach', name: 'Spinach', fr: "Épinards", emoji: '🥬', category: 'vegetable', t: [3, 4, 5, 6, 9, 10, 11], m: r(10, 4) },
  { id: 'sweet-corn', name: 'Sweet corn', fr: "Maïs doux", emoji: '🌽', category: 'vegetable', t: r(8, 9), m: r(7, 9) },
  { id: 'tomato', name: 'Tomato', fr: "Tomate", emoji: '🍅', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'turnip', name: 'Turnip', fr: "Navet", emoji: '🥔', category: 'vegetable', t: r(10, 3), m: r(11, 3) },
  { id: 'wild-garlic', name: 'Wild garlic', fr: "Ail des ours", emoji: '🌿', category: 'vegetable', t: r(3, 5), m: r(2, 4) },

  // ---------- Mushrooms ----------
  { id: 'chanterelle', name: 'Chanterelles', fr: "Girolles", emoji: '🍄', category: 'mushroom', t: r(7, 10), m: r(9, 11) },
  { id: 'porcini', name: 'Porcini / ceps', fr: "Cèpes", emoji: '🍄', category: 'mushroom', t: r(8, 11), m: r(9, 11) },
  { id: 'morel', name: 'Morels', fr: "Morilles", emoji: '🍄', category: 'mushroom', t: r(3, 5), m: r(3, 4) },

  // ---------- Fruits ----------
  { id: 'apple', name: 'Apple', fr: "Pomme", emoji: '🍎', category: 'fruit', t: r(8, 3), m: r(8, 2) },
  { id: 'pear', name: 'Pear', fr: "Poire", emoji: '🍐', category: 'fruit', t: r(8, 2), m: r(8, 1) },
  { id: 'apricot', name: 'Apricot', fr: "Abricot", emoji: '🍑', category: 'fruit', t: r(6, 8), m: r(5, 7) },
  { id: 'blackberry', name: 'Blackberries', fr: "Mûres", emoji: '🫐', category: 'fruit', t: r(8, 9), m: r(7, 9) },
  { id: 'blueberry', name: 'Blueberries', fr: "Myrtilles", emoji: '🫐', category: 'fruit', t: r(7, 9), m: r(5, 8) },
  { id: 'cherry', name: 'Cherries', fr: "Cerises", emoji: '🍒', category: 'fruit', t: r(5, 7), m: r(5, 6) },
  { id: 'fig', name: 'Fresh figs', fr: "Figues fraîches", emoji: '🟤', category: 'fruit', t: r(8, 10), m: r(7, 10) },
  { id: 'grapes', name: 'Grapes', fr: "Raisin", emoji: '🍇', category: 'fruit', t: r(9, 10), m: r(8, 10) },
  { id: 'kiwi', name: 'Kiwi', fr: "Kiwi", emoji: '🥝', category: 'fruit', t: r(11, 3), m: r(11, 4) },
  { id: 'clementine', name: 'Clementine / mandarin', fr: "Clémentine / mandarine", emoji: '🍊', category: 'fruit', t: r(11, 2), m: r(11, 2) },
  { id: 'orange', name: 'Orange', fr: "Orange", emoji: '🍊', category: 'fruit', t: r(12, 3), m: r(12, 4) },
  { id: 'blood-orange', name: 'Blood orange', fr: "Orange sanguine", emoji: '🍊', category: 'fruit', t: r(1, 3), m: r(1, 3) },
  { id: 'lemon', name: 'Lemon', fr: "Citron", emoji: '🍋', category: 'fruit', t: r(12, 4), m: r(11, 5) },
  { id: 'melon', name: 'Melon', fr: "Melon", emoji: '🍈', category: 'fruit', t: r(6, 9), m: r(6, 9) },
  { id: 'watermelon', name: 'Watermelon', fr: "Pastèque", emoji: '🍉', category: 'fruit', t: r(7, 8), m: r(6, 9) },
  { id: 'peach', name: 'Peach / nectarine', fr: "Pêche / nectarine", emoji: '🍑', category: 'fruit', t: r(6, 9), m: r(5, 9) },
  { id: 'plum', name: 'Plums', fr: "Prunes", emoji: '🟣', category: 'fruit', t: r(7, 9), m: r(6, 9) },
  { id: 'mirabelle', name: 'Mirabelle plums', fr: "Mirabelles", emoji: '🟡', category: 'fruit', t: r(8, 9), m: r(8, 9) },
  { id: 'quince', name: 'Quince', fr: "Coing", emoji: '🍐', category: 'fruit', t: r(10, 11), m: r(9, 11) },
  { id: 'raspberry', name: 'Raspberries', fr: "Framboises", emoji: '🍓', category: 'fruit', t: r(6, 9), m: r(5, 9) },
  { id: 'redcurrant', name: 'Redcurrants', fr: "Groseilles", emoji: '🔴', category: 'fruit', t: r(6, 8), m: r(6, 7) },
  { id: 'strawberry', name: 'Strawberries', fr: "Fraises", emoji: '🍓', category: 'fruit', t: r(5, 7), m: r(3, 6) },
  { id: 'pomegranate', name: 'Pomegranate', fr: "Grenade", emoji: '🔴', category: 'fruit', t: r(10, 12), m: r(9, 12) },
  { id: 'persimmon', name: 'Persimmon / kaki', fr: "Kaki", emoji: '🟠', category: 'fruit', t: r(10, 12), m: r(10, 12) },

  // ---------- Herbs & flowers ----------
  { id: 'basil', name: 'Basil', fr: "Basilic", emoji: '🌿', category: 'herb', t: r(6, 9), m: r(5, 10) },
  { id: 'elderflower', name: 'Elderflower', fr: "Fleur de sureau", emoji: '🌼', category: 'herb', t: r(5, 6), m: r(4, 5) },

  // ---------- Nuts ----------
  { id: 'chestnut', name: 'Chestnuts', fr: "Châtaignes", emoji: '🌰', category: 'nut', t: r(10, 12), m: r(10, 12) },
  { id: 'walnut', name: 'Fresh walnuts', fr: "Noix fraîches", emoji: '🌰', category: 'nut', t: r(9, 11), m: r(9, 11) },
  { id: 'hazelnut', name: 'Hazelnuts', fr: "Noisettes", emoji: '🌰', category: 'nut', t: r(9, 10), m: r(8, 10) },

  // ---------- Seafood ----------
  { id: 'mussels', name: 'Mussels', fr: "Moules", emoji: '🦪', category: 'seafood', t: r(7, 1), m: r(6, 12) },
  { id: 'oysters', name: 'Oysters', fr: "Huîtres", emoji: '🦪', category: 'seafood', t: r(9, 4), m: r(10, 4) },
  { id: 'scallops', name: 'Scallops', fr: "Coquilles Saint-Jacques", emoji: '🐚', category: 'seafood', t: r(10, 5), m: r(11, 3) },
  { id: 'sardines', name: 'Sardines', fr: "Sardines", emoji: '🐟', category: 'seafood', t: r(5, 9), m: r(5, 10) },
  { id: 'mackerel', name: 'Mackerel', fr: "Maquereau", emoji: '🐟', category: 'seafood', t: r(3, 9), m: r(3, 7) },
  { id: 'herring', name: 'Herring', fr: "Hareng", emoji: '🐟', category: 'seafood', t: r(10, 3), m: r(11, 2) },
]

const BY_ID = new Map(PRODUCE.map((p) => [p.id, p]))

export function getProduce(id: string | null | undefined): Produce | undefined {
  return id ? BY_ID.get(id) : undefined
}

export function produceName(p: Produce, lang: string): string {
  return lang === 'fr' ? p.fr : p.name
}

export const CATEGORY_LABEL: Record<Category, string> = {
  vegetable: 'Vegetable',
  fruit: 'Fruit',
  mushroom: 'Mushroom',
  seafood: 'Seafood',
  herb: 'Herb',
  nut: 'Nut',
}
