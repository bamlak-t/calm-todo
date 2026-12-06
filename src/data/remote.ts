import { PostgrestClient } from '@supabase/postgrest-js'

import { decodeFeedUrl, encodeFeedUrl } from '@/lib/links'
import type {
  EventPatch,
  ExternalCalendar,
  ExternalEvent,
  Session,
  SessionEvent,
  SessionPatch,
  TodoSnapshot,
} from '@/types'

import { isRecord, toCalendar, toSession, toSessionEvent } from './normalize'

/** Persistence operations the stores need from a backend. */
export interface RemoteRepository {
  fetchSnapshot(): Promise<TodoSnapshot>
  insertSession(session: Session): Promise<void>
  updateSession(id: string, patch: SessionPatch): Promise<void>
  deleteSession(id: string): Promise<void>
  insertEvent(event: SessionEvent): Promise<void>
  updateEvent(id: string, patch: EventPatch): Promise<void>
  deleteEvent(id: string): Promise<void>
  fetchCalendars(): Promise<ExternalCalendar[]>
  insertCalendar(calendar: ExternalCalendar): Promise<void>
  deleteCalendar(id: string): Promise<void>
  fetchCalendarEvents(calendar: ExternalCalendar): Promise<ExternalEvent[]>
}

interface QueryResult<T> {
  data: T | null
  error: { message: string } | null
}

/** Supabase returns errors as values; surface them as thrown `Error`s. */
async function unwrap<T>(query: PromiseLike<QueryResult<T>>): Promise<T> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as T
}

const toRecords = (data: unknown): Record<string, unknown>[] =>
  Array.isArray(data) ? data.filter(isRecord) : []

function sessionRow({ created_at: _createdAt, ...session }: Session) {
  return session
}

function eventRow({ created_at: _createdAt, ...event }: SessionEvent) {
  return event
}

/**
 * Only the REST (PostgREST) part of Supabase is used, so the lightweight `@supabase/postgrest-js`
 * client is used directly instead of the full `@supabase/supabase-js` bundle (auth, storage,
 * realtime). Headers match what supabase-js sends for an anonymous session.
 */
export function createSupabaseRepository(
  projectUrl: string,
  publishableKey: string,
): RemoteRepository {
  const client = new PostgrestClient(`${projectUrl}/rest/v1`, {
    headers: { apikey: publishableKey, Authorization: `Bearer ${publishableKey}` },
  })

  return {
    async fetchSnapshot() {
      const [sessions, events] = await Promise.all([
        unwrap(client.from('todo_sessions').select('*')),
        unwrap(client.from('session_events').select('*')),
      ])
      return {
        sessions: toRecords(sessions).map((row) => toSession(row)),
        events: toRecords(events).map((row) => toSessionEvent(row)),
      }
    },

    async insertSession(session) {
      await unwrap(client.from('todo_sessions').insert(sessionRow(session)))
    },

    async updateSession(id, patch) {
      await unwrap(client.from('todo_sessions').update(patch).eq('id', id))
    },

    async deleteSession(id) {
      // Children first, in case the foreign key was created without ON DELETE CASCADE.
      await unwrap(client.from('session_events').delete().eq('session_id', id))
      await unwrap(client.from('todo_sessions').delete().eq('id', id))
    },

    async insertEvent(event) {
      await unwrap(client.from('session_events').insert(eventRow(event)))
    },

    async updateEvent(id, patch) {
      await unwrap(client.from('session_events').update(patch).eq('id', id))
    },

    async deleteEvent(id) {
      await unwrap(client.from('session_events').delete().eq('id', id))
    },

    async fetchCalendars() {
      const rows = await unwrap(client.from('external_calendars').select('*'))
      return toRecords(rows).map((row) => toCalendar(row, decodeFeedUrl))
    },

    async insertCalendar(calendar) {
      await unwrap(
        client.from('external_calendars').insert({ ...calendar, url: encodeFeedUrl(calendar.url) }),
      )
    },

    async deleteCalendar(id) {
      await unwrap(client.from('external_calendars').delete().eq('id', id))
    },

    async fetchCalendarEvents(calendar) {
      // The ical-proxy edge function fetches and parses the feed server-side to avoid CORS.
      const endpoint = `${projectUrl}/functions/v1/ical-proxy?url=${encodeURIComponent(calendar.url)}`
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error(`${calendar.name}: HTTP ${response.status}`)

      const body: unknown = await response.json()
      return toRecords(body)
        .filter((e) => typeof e.date === 'string')
        .map((e) => ({
          summary: typeof e.summary === 'string' ? e.summary : 'Busy',
          date: e.date as string,
          calendarId: calendar.id,
          calendarName: calendar.name,
          source: calendar.type,
        }))
    },
  }
}

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

/** The configured backend, or `null` to run in local-only (localStorage) mode. */
export const remoteRepository: RemoteRepository | null =
  projectUrl && publishableKey ? createSupabaseRepository(projectUrl, publishableKey) : null
