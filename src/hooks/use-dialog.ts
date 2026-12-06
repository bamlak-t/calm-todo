import { useCallback } from 'react'

import { useRetainedValue } from '@/hooks/use-retained-value'
import { useUiStore, type DialogKey, type DialogState } from '@/store/ui-store'

/** Binds a Radix `<Dialog>` to its slot in the UI store. */
export function useDialog<K extends DialogKey>(key: K) {
  const current = useUiStore((s) => s.dialogs[key]) as DialogState[K]
  const closeDialog = useUiStore((s) => s.closeDialog)
  const value = useRetainedValue(current)

  const close = useCallback(() => closeDialog(key), [closeDialog, key])
  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) close()
    },
    [close],
  )

  return { open: current !== null, value, close, onOpenChange }
}
