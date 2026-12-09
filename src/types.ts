/** ISO calendar date, `yyyy-MM-dd`. */
export type IsoDate = string

export type CategoryKey = 'food-drink' | 'entertainment' | 'shopping' | 'general'

/** A todo "session": a ranked grouping of events, optionally allocated to a date range. */
export interface Session {
  id: string
  title: string
  rank: number
  allocated_date: IsoDate | null
  end_date: IsoDate | null
  completed: boolean
  notes: string
  created_at: string
}

/** A sub-event belonging to a session. */
export interface SessionEvent {
  id: string
  session_id: string
  title: string
  category: CategoryKey
  event_date: IsoDate | null
  /** Local wall-clock time, `HH:mm` or `HH:mm:ss`. `null` means no specific time. */
  event_time: string | null
  location: string
  completed: boolean
  created_at: string
}

export type CalendarProvider = 'google' | 'apple'

export interface ExternalCalendar {
  id: string
  name: string
  type: CalendarProvider
  url: string
  color: string
  active: boolean
}

export interface ExternalEvent {
  summary: string
  date: IsoDate
  calendarId: string
  calendarName: string
  source: CalendarProvider
}

export interface TodoSnapshot {
  sessions: Session[]
  events: SessionEvent[]
}

export type SessionInput = Pick<Session, 'title' | 'rank' | 'allocated_date' | 'end_date' | 'notes'>

export type SessionPatch = Partial<Omit<Session, 'id' | 'created_at'>>

export type EventInput = Pick<
  SessionEvent,
  'session_id' | 'title' | 'category' | 'event_date' | 'event_time' | 'location'
>

export type EventPatch = Partial<Omit<SessionEvent, 'id' | 'created_at'>>

export type CalendarInput = Pick<ExternalCalendar, 'name' | 'type' | 'url'>
