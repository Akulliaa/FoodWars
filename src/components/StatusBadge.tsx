import type { DuelStatus } from '../lib/types.ts'
import { useI18n } from '../i18n/index.tsx'

export default function StatusBadge({ status }: { status: DuelStatus }) {
  const { t } = useI18n()
  return <span className={`stamp stamp-${status}`}>{t.status[status]}</span>
}
