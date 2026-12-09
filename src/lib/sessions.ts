import { CATEGORIES, INBOX_TITLE } from '@/lib/constants'
import { clampDate, formatTime } from '@/lib/dates'
import type { ExternalEvent, IsoDate, Session, SessionEvent } from '@/types'

export type EventsBySession = ReadonlyMap<string, SessionEvent[]>

export function isInbox(session: Session): boolean {
  return session.title === INBOX_TITLE
}

/** The inbox session; if duplicates exist (legacy data), the oldest one wins. */
export function findInbox(sessions: readonly Session[]): Session | undefined {
  return sessions.filter(isInbox).sort(compareSessions)[0]
}

/** A session shows on the calendar when it is a regular session with a start date. */
export function isScheduled(session: Session): session is Session & { allocated_date: IsoDate } {
  return !isInbox(session) && session.allocated_date !== null
}

/** Priority order: rank ascending, then creation time for ties. */
export function compareSessions(a: Session, b: Session): number {
  return a.rank - b.rank || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
}

/** Chronological order; undated events last, untimed events first within a day. */
export function compareEvents(a: SessionEvent, b: SessionEvent): number {
  const dateA = a.event_date ?? '9999-99-99'
  const dateB = b.event_date ?? '9999-99-99'
  return (
    dateA.localeCompare(dateB) ||
    (a.event_time ?? '').localeCompare(b.event_time ?? '') ||
    a.created_at.localeCompare(b.created_at)
  )
}

export function groupEventsBySession(events: readonly SessionEvent[]): Map<string, SessionEvent[]> {
  const groups = new Map<string, SessionEvent[]>()
  for (const event of [...events].sort(compareEvents)) {
    const group = groups.get(event.session_id)
    if (group) group.push(event)
    else groups.set(event.session_id, [event])
  }
  return groups
}

export function isSessionComplete(session: Session, events: readonly SessionEvent[]): boolean {
  if (isInbox(session)) return false
  return session.completed || (events.length > 0 && events.every((e) => e.completed))
}

export function sessionEndDate(session: Session): IsoDate | null {
  return session.end_date ?? session.allocated_date
}

export function sessionCoversDate(session: Session, date: IsoDate): boolean {
  if (!session.allocated_date) return false
  return date >= session.allocated_date && date <= (sessionEndDate(session) as IsoDate)
}

/** The date an event appears on: its own date, falling back to the session start. */
export function eventDisplayDate(event: SessionEvent, session: Session): IsoDate | null {
  return event.event_date ?? session.allocated_date
}

/** Allowed event dates for a scheduled session, or `null` when any date is fine. */
export function sessionDateBounds(session: Session): { min: IsoDate; max: IsoDate } | null {
  if (!isScheduled(session)) return null
  return { min: session.allocated_date, max: session.end_date ?? session.allocated_date }
}

/**
 * Picks a sensible date for an event that is joining `session`: keeps its date when it falls
 * inside the session range, otherwise snaps it into the range.
 */
export function dateForSession(date: IsoDate | null, session: Session): IsoDate | null {
  const bounds = sessionDateBounds(session)
  if (!bounds) return date
  return date ? clampDate(date, bounds.min, bounds.max) : bounds.min
}

export interface SessionFilter {
  query: string
  showCompleted: boolean
}

/** Sorted sessions matching the search query and completed toggle (both filters apply). */
export function filterSessions(
  sessions: readonly Session[],
  eventsBySession: EventsBySession,
  { query, showCompleted }: SessionFilter,
): Session[] {
  const needle = query.trim().toLowerCase()
  return [...sessions].sort(compareSessions).filter((session) => {
    const events = eventsBySession.get(session.id) ?? []
    if (!showCompleted && isSessionComplete(session, events)) return false
    if (!needle) return true
    return (
      session.title.toLowerCase().includes(needle) ||
      session.notes.toLowerCase().includes(needle) ||
      events.some((e) => e.title.toLowerCase().includes(needle))
    )
  })
}

/** Incomplete regular sessions, plus the inbox while it still holds open events. */
export function countPending(
  sessions: readonly Session[],
  eventsBySession: EventsBySession,
): number {
  return sessions.filter((session) => {
    const events = eventsBySession.get(session.id) ?? []
    if (isInbox(session)) return events.some((e) => !e.completed)
    return !isSessionComplete(session, events)
  }).length
}

export interface RankChange {
  id: string
  rank: number
}

/**
 * Swaps a session with its visible neighbour and renumbers every regular session 1..n, so ties
 * (e.g. several sessions created with rank 1) can always be reordered. Returns only the sessions
 * whose rank actually changes.
 */
export function computeReorder(
  sessions: readonly Session[],
  sessionId: string,
  direction: -1 | 1,
  visibleIds: readonly string[],
): RankChange[] {
  const ordered = sessions.filter((s) => !isInbox(s)).sort(compareSessions)
  const orderedIds = ordered.map((s) => s.id)
  const visible = visibleIds.filter((id) => orderedIds.includes(id))

  const neighbourId = visible[visible.indexOf(sessionId) + direction]
  if (!visible.includes(sessionId) || !neighbourId) return []

  const from = orderedIds.indexOf(sessionId)
  const to = orderedIds.indexOf(neighbourId)
  ;[orderedIds[from], orderedIds[to]] = [orderedIds[to], orderedIds[from]]

  const currentRank = new Map(ordered.map((s) => [s.id, s.rank]))
  return orderedIds
    .map((id, index) => ({ id, rank: index + 1 }))
    .filter(({ id, rank }) => currentRank.get(id) !== rank)
}

export type CalendarItem =
  | { kind: 'session'; session: Session }
  | { kind: 'event'; event: SessionEvent; session: Session }
  | { kind: 'external'; event: ExternalEvent }

/**
 * Chips for one calendar cell: each scheduled session covering the day followed by its events on
 * that day, then external calendar events. Events are placed by their own date, so they stay
 * visible even if the parent session's range is later changed.
 */
export function getCalendarItems(
  date: IsoDate,
  sessions: readonly Session[],
  eventsBySession: EventsBySession,
  externalEvents: readonly ExternalEvent[],
): CalendarItem[] {
  const items: CalendarItem[] = []
  for (const session of [...sessions].filter(isScheduled).sort(compareSessions)) {
    if (sessionCoversDate(session, date)) items.push({ kind: 'session', session })
    for (const event of eventsBySession.get(session.id) ?? []) {
      if (eventDisplayDate(event, session) === date) items.push({ kind: 'event', event, session })
    }
  }
  for (const event of externalEvents) {
    if (event.date === date) items.push({ kind: 'external', event })
  }
  return items
}

export interface TimelineEntry {
  key: string
  time: string
  title: string
  subtitle: string
  color: string
  location: string
  completed: boolean
  target: { type: 'event'; id: string } | { type: 'session'; id: string } | null
}

/** Day-detail timeline: all-day entries first, then timed entries in chronological order. */
export function buildDayTimeline(
  date: IsoDate,
  sessions: readonly Session[],
  eventsBySession: EventsBySession,
  externalEvents: readonly ExternalEvent[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = []

  for (const item of getCalendarItems(date, sessions, eventsBySession, externalEvents)) {
    if (item.kind === 'event') {
      const category = CATEGORIES[item.event.category]
      entries.push({
        key: `event-${item.event.id}`,
        time: formatTime(item.event.event_time),
        title: item.event.title,
        subtitle: `${item.session.title} - ${category.name}`,
        color: category.color,
        location: item.event.location,
        completed: item.event.completed,
        target: { type: 'event', id: item.event.id },
      })
    } else if (item.kind === 'session') {
      // Sessions only get their own row when they have no events to show on their start day.
      const events = eventsBySession.get(item.session.id) ?? []
      if (events.length > 0 || item.session.allocated_date !== date) continue
      entries.push({
        key: `session-${item.session.id}`,
        time: '',
        title: item.session.title,
        subtitle: 'Session',
        color: 'var(--border-color)',
        location: '',
        completed: item.session.completed,
        target: { type: 'session', id: item.session.id },
      })
    } else {
      entries.push({
        key: `external-${item.event.calendarId}-${entries.length}`,
        time: '',
        title: item.event.summary,
        subtitle: `External Calendar - ${item.event.calendarName}`,
        color: item.event.source === 'google' ? 'var(--accent-blue)' : 'var(--accent-green)',
        location: '',
        completed: false,
        target: null,
      })
    }
  }

  return entries.sort((a, b) => a.time.localeCompare(b.time))
}
