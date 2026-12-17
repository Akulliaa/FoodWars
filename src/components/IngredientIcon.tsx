import type { CSSProperties } from 'react'
import { ingredientIconUri } from '../data/icons.ts'

interface Props {
  id: string | null | undefined
  /** px; omit to let CSS decide (e.g. responsive hero sizes) */
  size?: number
  /** spinning speed-lines + glow behind the medallion */
  burst?: boolean
  alt?: string
  className?: string
}

export default function IngredientIcon({ id, size, burst = false, alt = '', className = '' }: Props) {
  return (
    // The rays/glow live on the wrapper so they always stay *behind* the plate,
    // even when the wrapper is animated (transforms create a new stacking context).
    <span className={`medal-wrap${burst ? ' burst' : ''} ${className}`} style={size ? ({ '--size': `${size}px` } as CSSProperties) : undefined}>
      <span className="medal">
        <img src={ingredientIconUri(id)} alt={alt} draggable={false} />
      </span>
    </span>
  )
}
