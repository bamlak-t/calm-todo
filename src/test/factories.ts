import { INBOX_RANK, INBOX_TITLE } from '@/lib/constants'
import type { Session, SessionEvent } from '@/types'

let counter = 0
const nextId = (prefix: string) => `${prefix}-${++counter}`

export function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: nextId('s'),
    title: 'Session',
    rank: 1,
    allocated_date: null,
    end_date: null,
    completed: false,
    notes: '',
    created_at: `2026-01-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}

export function makeInbox(overrides: Partial<Session> = {}): Session {
  return makeSession({ title: INBOX_TITLE, rank: INBOX_RANK, ...overrides })
}

export function makeEvent(overrides: Partial<SessionEvent> = {}): SessionEvent {
  return {
    id: nextId('e'),
    session_id: 's-unknown',
    title: 'Event',
    category: 'general',
    event_date: null,
    event_time: null,
    location: '',
    completed: false,
    created_at: `2026-01-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}
