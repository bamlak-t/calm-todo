import { CALENDAR_PROVIDERS, DEFAULT_CATEGORY, isCategoryKey } from '@/lib/constants'
import type { CalendarProvider, ExternalCalendar, Session, SessionEvent } from '@/types'

/**
 * Converters from loosely-typed records (Supabase rows or legacy localStorage JSON) into the
 * app's strict domain types. Missing columns fall back to the same defaults as the SQL schema.
 */

type UnknownRecord = Record<string, unknown>

const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback

const nullableStr = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null

export function toSession(row: UnknownRecord): Session {
  return {
    id: str(row.id),
    title: str(row.title),
    rank: typeof row.rank === 'number' ? row.rank : Number(row.rank) || 1,
    allocated_date: nullableStr(row.allocated_date),
    end_date: nullableStr(row.end_date),
    completed: row.completed === true,
    notes: str(row.notes),
    created_at: str(row.created_at),
  }
}

export function toSessionEvent(row: UnknownRecord, sessionId?: string): SessionEvent {
  return {
    id: str(row.id),
    session_id: sessionId ?? str(row.session_id),
    title: str(row.title),
    category: isCategoryKey(row.category) ? row.category : DEFAULT_CATEGORY,
    event_date: nullableStr(row.event_date),
    event_time: nullableStr(row.event_time),
    location: str(row.location),
    completed: row.completed === true,
    created_at: str(row.created_at),
  }
}

export function toCalendar(
  row: UnknownRecord,
  decodeUrl: (url: string) => string,
): ExternalCalendar {
  const type: CalendarProvider = row.type === 'apple' ? 'apple' : 'google'
  return {
    id: str(row.id),
    name: str(row.name),
    type,
    url: decodeUrl(str(row.url)),
    color: str(row.color, CALENDAR_PROVIDERS[type].color),
    active: row.active !== false,
  }
}

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null
}
