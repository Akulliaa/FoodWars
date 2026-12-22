import type { ReactNode } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { date, money } from '../lib/format.ts'
import { dishCost, totalSpent } from '../lib/notebook.ts'
import type { Notebook } from '../lib/api.ts'
import type { RecipeTest } from '../lib/types.ts'

/** One tested recipe, collapsed to its title and date. */
export function TestItem({ test, children }: { test: RecipeTest; children?: ReactNode }) {
  return (
    <details className="test-item">
      <summary>
        {test.title} <span className="muted small">{date(test.created_at)}</span>
      </summary>
      {test.recipe && <p className="prewrap">{test.recipe}</p>}
      {test.notes && <blockquote className="prewrap">{test.notes}</blockquote>}
      {children}
    </details>
  )
}

/** Read-only shopping list + tests of a chef, shown once the plates are revealed. */
export default function NotebookDetails({ notes: { purchases, tests }, currency }: { notes: Notebook; currency: string }) {
  const { t } = useI18n()
  const cost = dishCost(purchases)
  const spent = totalSpent(purchases)
  return (
    <>
      {purchases.length > 0 && (
        <details>
          <summary>🛒 {t.notebook.shopping} · {money(cost, currency)}</summary>
          <ul className="shopping">
            {purchases.map((p) => (
              <li key={p.id}>
                <span className="grow">
                  {p.name} {p.quantity && <span className="muted small">{p.quantity}</span>}
                  {!p.in_dish && <span className="muted small"> · {t.notebook.testOnly}</span>}
                </span>
                <span className="coin">{money(p.price, currency)}</span>
              </li>
            ))}
          </ul>
          {spent !== cost && <p className="muted small">{t.notebook.totalSpent}: {money(spent, currency)}</p>}
        </details>
      )}
      {tests.length > 0 && (
        <details>
          <summary>🧪 {t.notebook.tests} ({tests.length})</summary>
          {tests.map((x) => <TestItem key={x.id} test={x} />)}
        </details>
      )}
    </>
  )
}
