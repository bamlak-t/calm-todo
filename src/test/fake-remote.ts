import { vi } from 'vitest'

import type { RemoteRepository } from '@/data/remote'
import type { ExternalCalendar, ExternalEvent, Session, SessionEvent } from '@/types'

/** In-memory `RemoteRepository` whose methods are spies; set `failNext` to reject one call. */
export function createFakeRemote(
  initial: { sessions?: Session[]; events?: SessionEvent[]; calendars?: ExternalCalendar[] } = {},
) {
  const db = {
    sessions: [...(initial.sessions ?? [])],
    events: [...(initial.events ?? [])],
    calendars: [...(initial.calendars ?? [])],
  }
  const control = { failNext: false, calendarEvents: [] as ExternalEvent[] }

  const op = <A extends unknown[], R>(fn: (...args: A) => R) =>
    vi.fn<(...args: A) => Promise<R>>(async (...args) => {
      if (control.failNext) {
        control.failNext = false
        throw new Error('network down')
      }
      return fn(...args)
    })

  const remote = {
    fetchSnapshot: op(() => ({ sessions: [...db.sessions], events: [...db.events] })),
    insertSession: op((s: Session) => void db.sessions.push(s)),
    updateSession: op((id: string, patch: Partial<Session>) => {
      db.sessions = db.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s))
    }),
    deleteSession: op((id: string) => {
      db.events = db.events.filter((e) => e.session_id !== id)
      db.sessions = db.sessions.filter((s) => s.id !== id)
    }),
    insertEvent: op((e: SessionEvent) => void db.events.push(e)),
    updateEvent: op((id: string, patch: Partial<SessionEvent>) => {
      db.events = db.events.map((e) => (e.id === id ? { ...e, ...patch } : e))
    }),
    deleteEvent: op((id: string) => {
      db.events = db.events.filter((e) => e.id !== id)
    }),
    fetchCalendars: op(() => [...db.calendars]),
    insertCalendar: op((c: ExternalCalendar) => void db.calendars.push(c)),
    deleteCalendar: op((id: string) => {
      db.calendars = db.calendars.filter((c) => c.id !== id)
    }),
    fetchCalendarEvents: op((c: ExternalCalendar) =>
      control.calendarEvents.filter((e) => e.calendarId === c.id),
    ),
  } satisfies RemoteRepository

  return { remote, db, control }
}
