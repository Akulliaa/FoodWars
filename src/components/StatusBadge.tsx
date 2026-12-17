import type { DuelStatus } from '../lib/types.ts'

const LABEL: Record<DuelStatus, string> = {
  open: '🔪 Cooking week',
  judging: '⚖️ Judging',
  closed: '🏁 Closed',
}

export default function StatusBadge({ status }: { status: DuelStatus }) {
  return <span className={`badge badge-${status}`}>{LABEL[status]}</span>
}
