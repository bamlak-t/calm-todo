import { create } from 'zustand'

import { STORAGE_KEYS } from '@/lib/constants'

export type Theme = 'light' | 'dark'

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEYS.darkMode) === 'true' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/** The `.dark` class is also set by an inline script in index.html to avoid a flash on load. */
function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

interface ThemeStore {
  theme: Theme
  toggleTheme(): void
}

const useThemeStore = create<ThemeStore>()((set, get) => ({
  theme: readStoredTheme(),
  toggleTheme() {
    const theme: Theme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(theme)
    try {
      localStorage.setItem(STORAGE_KEYS.darkMode, String(theme === 'dark'))
    } catch {
      // Preference just won't persist.
    }
    set({ theme })
  },
}))

export const useTheme = useThemeStore
