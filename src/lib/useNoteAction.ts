import { useState } from 'react'
import { errMsg } from './supabase.ts'
import type { WriteResult } from './api.ts'
import { useI18n } from '../i18n/index.tsx'

/** Shared by the notebook cards: run a write, then `done`, then refresh; explains when judging locked the notebook. */
export function useNoteAction(onChanged: () => Promise<void>) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<WriteResult>, done?: () => void) {
    setBusy(true)
    setError('')
    try {
      if ((await action()) === 'locked') setError(t.notebook.locked)
      else {
        done?.()
        await onChanged()
      }
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run }
}
