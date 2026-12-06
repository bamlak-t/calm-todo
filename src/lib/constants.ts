import type { CalendarProvider, CategoryKey } from '@/types'

export const INBOX_TITLE = 'Inbox (Unplanned)'
export const INBOX_RANK = 9999
export const INBOX_NOTES = 'Loose tasks go here. Move them to a planned session later.'

export const SESSIONS_PER_PAGE = 10

export interface CategoryInfo {
  name: string
  /** CSS colour value used for chips, badges and the active pill. */
  color: string
}

export const CATEGORIES: Record<CategoryKey, CategoryInfo> = {
  'food-drink': { name: 'Consume', color: 'var(--accent-yellow)' },
  entertainment: { name: 'Watch', color: 'var(--accent-blue)' },
  shopping: { name: 'Buy', color: 'var(--accent-orange)' },
  general: { name: 'General', color: 'var(--category-general)' },
}

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[]

export const DEFAULT_CATEGORY: CategoryKey = 'general'

export function isCategoryKey(value: unknown): value is CategoryKey {
  return typeof value === 'string' && value in CATEGORIES
}

export const CALENDAR_PROVIDERS: Record<CalendarProvider, { label: string; color: string }> = {
  google: { label: 'Google', color: '#3b82f6' },
  apple: { label: 'Apple', color: '#10b981' },
}

/** localStorage keys. The first three are shared with the original vanilla app. */
export const STORAGE_KEYS = {
  sessions: 'calmtodo_sessions',
  calendars: 'calmtodo_ext_cals',
  darkMode: 'calmtodo_dark_mode',
} as const
