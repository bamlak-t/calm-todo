import { create } from 'zustand'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  destructive?: boolean
}

interface ConfirmStore {
  request: (ConfirmOptions & { resolve: (confirmed: boolean) => void }) | null
  settle(confirmed: boolean): void
}

export const useConfirmStore = create<ConfirmStore>()((set, get) => ({
  request: null,
  settle(confirmed) {
    get().request?.resolve(confirmed)
    set({ request: null })
  },
}))

/** Promise-based replacement for `window.confirm`, rendered by `<ConfirmDialog />`. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  // A newer request supersedes (and cancels) any pending one.
  useConfirmStore.getState().settle(false)
  return new Promise((resolve) => useConfirmStore.setState({ request: { ...options, resolve } }))
}
