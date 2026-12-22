import type { Purchase } from './types.ts'

/** Sum in cents so 0.1 + 0.2 stays 0.30. */
const sum = (items: Purchase[]) => items.reduce((cents, p) => cents + Math.round(Number(p.price) * 100), 0) / 100

/** Everything the chef spent on the duel, trial runs included. */
export const totalSpent = (items: Purchase[]) => sum(items)

/** Only what goes into the final plate: this is what the budget rule looks at. */
export const dishCost = (items: Purchase[]) => sum(items.filter((p) => p.in_dish))

/** Add the final dish's purchases to the recipe's ingredient text, skipping lines that are already there. */
export function mergeIngredients(text: string, items: Purchase[], formatPrice: (n: number) => string): string {
  const lines = text.split('\n').map((l) => l.trim())
  const added = items
    .filter((p) => p.in_dish)
    .map((p) => `${[p.quantity, p.name].filter(Boolean).join(' ')} — ${formatPrice(Number(p.price))}`)
    .filter((l) => !lines.includes(l))
  return [text.trimEnd(), ...added].filter(Boolean).join('\n')
}
