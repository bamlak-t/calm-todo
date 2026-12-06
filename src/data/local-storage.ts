import { STORAGE_KEYS } from '@/lib/constants'
import type { ExternalCalendar, TodoSnapshot } from '@/types'

import { isRecord, toCalendar, toSession, toSessionEvent } from './normalize'

/*
 * Browser persistence. In local-only mode this is the source of truth; with Supabase it is a cache
 * that makes the first paint instant. Sessions are stored in the original app's nested
 * `[{ ...session, events: [...] }]` shape so existing local data keeps working.
 */

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be full or blocked (private mode); the app keeps working in memory.
  }
}

export function loadLocalSnapshot(): TodoSnapshot | null {
  const data = readJson(STORAGE_KEYS.sessions)
  if (!Array.isArray(data)) return null

  const snapshot: TodoSnapshot = { sessions: [], events: [] }
  for (const row of data.filter(isRecord)) {
    const session = toSession(row)
    if (!session.id) continue
    snapshot.sessions.push(session)
    const events = Array.isArray(row.events) ? row.events.filter(isRecord) : []
    snapshot.events.push(...events.map((e) => toSessionEvent(e, session.id)))
  }
  return snapshot
}

export function saveLocalSnapshot({ sessions, events }: TodoSnapshot): void {
  writeJson(
    STORAGE_KEYS.sessions,
    sessions.map((session) => ({
      ...session,
      events: events.filter((e) => e.session_id === session.id),
    })),
  )
}

export function loadLocalCalendars(): ExternalCalendar[] {
  const data = readJson(STORAGE_KEYS.calendars)
  if (!Array.isArray(data)) return []
  return data.filter(isRecord).map((row) => toCalendar(row, (url) => url))
}

export function saveLocalCalendars(calendars: ExternalCalendar[]): void {
  writeJson(STORAGE_KEYS.calendars, calendars)
}
