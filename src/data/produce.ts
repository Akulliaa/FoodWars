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
  { id: 'artichoke', name: 'Artichoke', emoji: '🌿', category: 'vegetable', t: r(5, 9), m: r(10, 5) },
  { id: 'asparagus', name: 'Asparagus', emoji: '🌱', category: 'vegetable', t: r(4, 6), m: r(3, 5) },
  { id: 'beetroot', name: 'Beetroot', emoji: '🟣', category: 'vegetable', t: r(7, 3), m: r(10, 6) },
  { id: 'black-radish', name: 'Black radish', emoji: '⚫', category: 'vegetable', t: r(10, 2), m: r(11, 2) },
  { id: 'broccoli', name: 'Broccoli', emoji: '🥦', category: 'vegetable', t: r(6, 11), m: r(10, 4) },
  { id: 'brussels-sprouts', name: 'Brussels sprouts', emoji: '🥬', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'butternut', name: 'Winter squash (butternut, red kuri…)', emoji: '🎃', category: 'vegetable', t: r(9, 1), m: r(9, 12) },
  { id: 'cabbage', name: 'Green / savoy cabbage', emoji: '🥬', category: 'vegetable', t: r(9, 3), m: r(10, 4) },
  { id: 'red-cabbage', name: 'Red cabbage', emoji: '🟣', category: 'vegetable', t: r(9, 3), m: r(10, 3) },
  { id: 'carrot', name: 'Carrot', emoji: '🥕', category: 'vegetable', t: r(5, 3), m: ALL },
  { id: 'cauliflower', name: 'Cauliflower', emoji: '🥦', category: 'vegetable', t: r(9, 4), m: r(10, 4) },
  { id: 'celeriac', name: 'Celeriac', emoji: '🥔', category: 'vegetable', t: r(9, 3), m: r(10, 3) },
  { id: 'chard', name: 'Swiss chard', emoji: '🥬', category: 'vegetable', t: r(5, 11), m: r(9, 5) },
  { id: 'chicory', name: 'Chicory / Belgian endive', emoji: '🥬', category: 'vegetable', t: r(10, 4), m: r(10, 3) },
  { id: 'courgette', name: 'Courgette / zucchini', emoji: '🥒', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'cucumber', name: 'Cucumber', emoji: '🥒', category: 'vegetable', t: r(6, 9), m: r(5, 9) },
  { id: 'eggplant', name: 'Eggplant / aubergine', emoji: '🍆', category: 'vegetable', t: r(7, 9), m: r(6, 10) },
  { id: 'fennel', name: 'Fennel', emoji: '🌿', category: 'vegetable', t: r(6, 11), m: r(10, 5) },
  { id: 'green-beans', name: 'Green beans', emoji: '🫛', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'jerusalem-artichoke', name: 'Jerusalem artichoke', emoji: '🥔', category: 'vegetable', t: r(10, 3), m: r(11, 3) },
  { id: 'kale', name: 'Kale', emoji: '🥬', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'leek', name: 'Leek', emoji: '🧅', category: 'vegetable', t: r(9, 4), m: r(10, 4) },
  { id: 'lettuce', name: 'Lettuce', emoji: '🥗', category: 'vegetable', t: r(5, 10), m: r(10, 5) },
  { id: 'new-potatoes', name: 'New potatoes', emoji: '🥔', category: 'vegetable', t: r(5, 7), m: r(3, 6) },
  { id: 'parsnip', name: 'Parsnip', emoji: '🥕', category: 'vegetable', t: r(10, 3), m: r(11, 2) },
  { id: 'peas', name: 'Fresh peas', emoji: '🫛', category: 'vegetable', t: r(5, 7), m: r(3, 5) },
  { id: 'bell-pepper', name: 'Bell pepper', emoji: '🫑', category: 'vegetable', t: r(7, 10), m: r(6, 10) },
  { id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', category: 'vegetable', t: r(9, 12), m: r(9, 12) },
  { id: 'radish', name: 'Radish', emoji: '🌶️', category: 'vegetable', t: r(4, 7), m: r(2, 6) },
  { id: 'rhubarb', name: 'Rhubarb', emoji: '🌿', category: 'vegetable', t: r(4, 6), m: r(3, 5) },
  { id: 'salsify', name: 'Salsify', emoji: '🥢', category: 'vegetable', t: r(10, 2), m: r(11, 2) },
  { id: 'spinach', name: 'Spinach', emoji: '🥬', category: 'vegetable', t: [3, 4, 5, 6, 9, 10, 11], m: r(10, 4) },
  { id: 'sweet-corn', name: 'Sweet corn', emoji: '🌽', category: 'vegetable', t: r(8, 9), m: r(7, 9) },
  { id: 'tomato', name: 'Tomato', emoji: '🍅', category: 'vegetable', t: r(6, 9), m: r(5, 10) },
  { id: 'turnip', name: 'Turnip', emoji: '🥔', category: 'vegetable', t: r(10, 3), m: r(11, 3) },
  { id: 'wild-garlic', name: 'Wild garlic', emoji: '🌿', category: 'vegetable', t: r(3, 5), m: r(2, 4) },

  // ---------- Mushrooms ----------
  { id: 'chanterelle', name: 'Chanterelles', emoji: '🍄', category: 'mushroom', t: r(7, 10), m: r(9, 11) },
  { id: 'porcini', name: 'Porcini / ceps', emoji: '🍄', category: 'mushroom', t: r(8, 11), m: r(9, 11) },
  { id: 'morel', name: 'Morels', emoji: '🍄', category: 'mushroom', t: r(3, 5), m: r(3, 4) },

  // ---------- Fruits ----------
  { id: 'apple', name: 'Apple', emoji: '🍎', category: 'fruit', t: r(8, 3), m: r(8, 2) },
  { id: 'pear', name: 'Pear', emoji: '🍐', category: 'fruit', t: r(8, 2), m: r(8, 1) },
  { id: 'apricot', name: 'Apricot', emoji: '🍑', category: 'fruit', t: r(6, 8), m: r(5, 7) },
  { id: 'blackberry', name: 'Blackberries', emoji: '🫐', category: 'fruit', t: r(8, 9), m: r(7, 9) },
  { id: 'blueberry', name: 'Blueberries', emoji: '🫐', category: 'fruit', t: r(7, 9), m: r(5, 8) },
  { id: 'cherry', name: 'Cherries', emoji: '🍒', category: 'fruit', t: r(5, 7), m: r(5, 6) },
  { id: 'fig', name: 'Fresh figs', emoji: '🟤', category: 'fruit', t: r(8, 10), m: r(7, 10) },
  { id: 'grapes', name: 'Grapes', emoji: '🍇', category: 'fruit', t: r(9, 10), m: r(8, 10) },
  { id: 'kiwi', name: 'Kiwi', emoji: '🥝', category: 'fruit', t: r(11, 3), m: r(11, 4) },
  { id: 'clementine', name: 'Clementine / mandarin', emoji: '🍊', category: 'fruit', t: r(11, 2), m: r(11, 2) },
  { id: 'orange', name: 'Orange', emoji: '🍊', category: 'fruit', t: r(12, 3), m: r(12, 4) },
  { id: 'blood-orange', name: 'Blood orange', emoji: '🍊', category: 'fruit', t: r(1, 3), m: r(1, 3) },
  { id: 'lemon', name: 'Lemon', emoji: '🍋', category: 'fruit', t: r(12, 4), m: r(11, 5) },
  { id: 'melon', name: 'Melon', emoji: '🍈', category: 'fruit', t: r(6, 9), m: r(6, 9) },
  { id: 'watermelon', name: 'Watermelon', emoji: '🍉', category: 'fruit', t: r(7, 8), m: r(6, 9) },
  { id: 'peach', name: 'Peach / nectarine', emoji: '🍑', category: 'fruit', t: r(6, 9), m: r(5, 9) },
  { id: 'plum', name: 'Plums', emoji: '🟣', category: 'fruit', t: r(7, 9), m: r(6, 9) },
  { id: 'mirabelle', name: 'Mirabelle plums', emoji: '🟡', category: 'fruit', t: r(8, 9), m: r(8, 9) },
  { id: 'quince', name: 'Quince', emoji: '🍐', category: 'fruit', t: r(10, 11), m: r(9, 11) },
  { id: 'raspberry', name: 'Raspberries', emoji: '🍓', category: 'fruit', t: r(6, 9), m: r(5, 9) },
  { id: 'redcurrant', name: 'Redcurrants', emoji: '🔴', category: 'fruit', t: r(6, 8), m: r(6, 7) },
  { id: 'strawberry', name: 'Strawberries', emoji: '🍓', category: 'fruit', t: r(5, 7), m: r(3, 6) },
  { id: 'pomegranate', name: 'Pomegranate', emoji: '🔴', category: 'fruit', t: r(10, 12), m: r(9, 12) },
  { id: 'persimmon', name: 'Persimmon / kaki', emoji: '🟠', category: 'fruit', t: r(10, 12), m: r(10, 12) },

  // ---------- Herbs & flowers ----------
  { id: 'basil', name: 'Basil', emoji: '🌿', category: 'herb', t: r(6, 9), m: r(5, 10) },
  { id: 'elderflower', name: 'Elderflower', emoji: '🌼', category: 'herb', t: r(5, 6), m: r(4, 5) },

  // ---------- Nuts ----------
  { id: 'chestnut', name: 'Chestnuts', emoji: '🌰', category: 'nut', t: r(10, 12), m: r(10, 12) },
  { id: 'walnut', name: 'Fresh walnuts', emoji: '🌰', category: 'nut', t: r(9, 11), m: r(9, 11) },
  { id: 'hazelnut', name: 'Hazelnuts', emoji: '🌰', category: 'nut', t: r(9, 10), m: r(8, 10) },

  // ---------- Seafood ----------
  { id: 'mussels', name: 'Mussels', emoji: '🦪', category: 'seafood', t: r(7, 1), m: r(6, 12) },
  { id: 'oysters', name: 'Oysters', emoji: '🦪', category: 'seafood', t: r(9, 4), m: r(10, 4) },
  { id: 'scallops', name: 'Scallops', emoji: '🐚', category: 'seafood', t: r(10, 5), m: r(11, 3) },
  { id: 'sardines', name: 'Sardines', emoji: '🐟', category: 'seafood', t: r(5, 9), m: r(5, 10) },
  { id: 'mackerel', name: 'Mackerel', emoji: '🐟', category: 'seafood', t: r(3, 9), m: r(3, 7) },
  { id: 'herring', name: 'Herring', emoji: '🐟', category: 'seafood', t: r(10, 3), m: r(11, 2) },
]

const BY_ID = new Map(PRODUCE.map((p) => [p.id, p]))

export function getProduce(id: string | null | undefined): Produce | undefined {
  return id ? BY_ID.get(id) : undefined
}

export const CATEGORY_LABEL: Record<Category, string> = {
  vegetable: 'Vegetable',
  fruit: 'Fruit',
  mushroom: 'Mushroom',
  seafood: 'Seafood',
  herb: 'Herb',
  nut: 'Nut',
}
