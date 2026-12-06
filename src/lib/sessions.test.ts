import { describe, expect, it } from 'vitest'

import { makeEvent, makeInbox, makeSession } from '@/test/factories'
import type { ExternalEvent } from '@/types'

import {
  buildDayTimeline,
  computeReorder,
  countPending,
  dateForSession,
  filterSessions,
  findInbox,
  getCalendarItems,
  groupEventsBySession,
  isSessionComplete,
} from './sessions'

describe('isSessionComplete', () => {
  it('is complete when flagged or when every event is done', () => {
    const session = makeSession()
    expect(isSessionComplete(session, [])).toBe(false)
    expect(isSessionComplete({ ...session, completed: true }, [])).toBe(true)
    expect(isSessionComplete(session, [makeEvent({ completed: true })])).toBe(true)
    expect(isSessionComplete(session, [makeEvent({ completed: true }), makeEvent()])).toBe(false)
  })

  it('never treats the inbox as complete', () => {
    expect(isSessionComplete(makeInbox({ completed: true }), [])).toBe(false)
  })
})

describe('filterSessions', () => {
  const open = makeSession({ title: 'Beach trip', rank: 2 })
  const done = makeSession({ title: 'Beach cleanup', rank: 1, completed: true })
  const other = makeSession({ title: 'Groceries', rank: 3, notes: 'near the beach' })
  const sessions = [other, done, open]
  const none = new Map()

  it('sorts by rank and hides completed sessions by default', () => {
    expect(filterSessions(sessions, none, { query: '', showCompleted: false })).toEqual([
      open,
      other,
    ])
    expect(filterSessions(sessions, none, { query: '', showCompleted: true })).toEqual([
      done,
      open,
      other,
    ])
  })

  it('keeps hiding completed sessions while searching (regression)', () => {
    expect(filterSessions(sessions, none, { query: 'beach', showCompleted: false })).toEqual([
      open,
      other,
    ])
  })

  it('matches event titles', () => {
    const event = makeEvent({ session_id: other.id, title: 'Buy sunscreen' })
    const grouped = groupEventsBySession([event])
    expect(filterSessions(sessions, grouped, { query: 'SUNSCREEN', showCompleted: false })).toEqual(
      [other],
    )
  })
})

describe('countPending', () => {
  it('ignores an empty inbox but counts one with open items', () => {
    const inbox = makeInbox()
    const session = makeSession()
    expect(countPending([inbox, session], new Map())).toBe(1)

    const grouped = groupEventsBySession([makeEvent({ session_id: inbox.id })])
    expect(countPending([inbox, session], grouped)).toBe(2)
  })
})

describe('computeReorder', () => {
  it('can reorder sessions that share a rank (regression)', () => {
    const a = makeSession({ rank: 1 })
    const b = makeSession({ rank: 1 })
    const c = makeSession({ rank: 1 })
    const ids = [a.id, b.id, c.id]
    expect(computeReorder([a, b, c], c.id, -1, ids)).toEqual([
      { id: c.id, rank: 2 },
      { id: b.id, rank: 3 },
    ])
  })

  it('swaps with the nearest visible neighbour, skipping hidden sessions', () => {
    const a = makeSession({ rank: 1 })
    const hidden = makeSession({ rank: 2 })
    const b = makeSession({ rank: 3 })
    expect(computeReorder([a, hidden, b], b.id, -1, [a.id, b.id])).toEqual([
      { id: b.id, rank: 1 },
      { id: a.id, rank: 3 },
    ])
  })

  it('does nothing at the edges or for the inbox', () => {
    const inbox = makeInbox()
    const a = makeSession({ rank: 1 })
    expect(computeReorder([a, inbox], a.id, -1, [a.id, inbox.id])).toEqual([])
    expect(computeReorder([a, inbox], a.id, 1, [a.id, inbox.id])).toEqual([])
    expect(computeReorder([a, inbox], inbox.id, -1, [a.id, inbox.id])).toEqual([])
  })
})

describe('dateForSession', () => {
  const session = makeSession({ allocated_date: '2026-07-03', end_date: '2026-07-05' })

  it('keeps dates inside the range and snaps others into it', () => {
    expect(dateForSession('2026-07-04', session)).toBe('2026-07-04')
    expect(dateForSession('2026-06-01', session)).toBe('2026-07-03')
    expect(dateForSession('2026-08-01', session)).toBe('2026-07-05')
    expect(dateForSession(null, session)).toBe('2026-07-03')
  })

  it('leaves dates alone for undated sessions and the inbox', () => {
    expect(dateForSession('2026-06-01', makeSession())).toBe('2026-06-01')
    expect(dateForSession('2026-06-01', makeInbox({ allocated_date: '2026-07-01' }))).toBe(
      '2026-06-01',
    )
  })
})

describe('findInbox', () => {
  it('picks the oldest inbox when duplicates exist', () => {
    const older = makeInbox({ created_at: '2025-01-01T00:00:00Z' })
    const newer = makeInbox({ created_at: '2026-01-01T00:00:00Z' })
    expect(findInbox([newer, makeSession(), older])).toBe(older)
  })
})

describe('getCalendarItems', () => {
  const trip = makeSession({ title: 'Trip', allocated_date: '2026-07-03', end_date: '2026-07-05' })
  const dinner = makeEvent({
    session_id: trip.id,
    event_date: '2026-07-04',
    event_time: '19:00:00',
  })
  const stray = makeEvent({ session_id: trip.id, event_date: '2026-07-10' })
  const inbox = makeInbox()
  const inboxItem = makeEvent({ session_id: inbox.id, event_date: '2026-07-04' })
  const external: ExternalEvent = {
    summary: 'Standup',
    date: '2026-07-04',
    calendarId: 'c1',
    calendarName: 'Work',
    source: 'google',
  }
  const grouped = groupEventsBySession([dinner, stray, inboxItem])

  it('lists covering sessions, their events on the day, then external events', () => {
    const items = getCalendarItems('2026-07-04', [trip, inbox], grouped, [external])
    expect(items.map((i) => i.kind)).toEqual(['session', 'event', 'external'])
  })

  it('keeps events visible on their own date even outside the session range', () => {
    const items = getCalendarItems('2026-07-10', [trip], grouped, [])
    expect(items).toEqual([{ kind: 'event', event: stray, session: trip }])
  })

  it('never shows inbox items on the calendar', () => {
    const items = getCalendarItems('2026-07-04', [inbox], grouped, [])
    expect(items).toEqual([])
  })
})

describe('buildDayTimeline', () => {
  it('puts all-day entries first and timed ones in order', () => {
    const empty = makeSession({ title: 'Empty', allocated_date: '2026-07-04' })
    const busy = makeSession({ title: 'Busy', allocated_date: '2026-07-04' })
    const late = makeEvent({ session_id: busy.id, title: 'Late', event_time: '21:00:00' })
    const early = makeEvent({ session_id: busy.id, title: 'Early', event_time: '08:00:00' })
    const grouped = groupEventsBySession([late, early])

    const timeline = buildDayTimeline('2026-07-04', [empty, busy], grouped, [])
    expect(timeline.map((e) => [e.time, e.title])).toEqual([
      ['', 'Empty'],
      ['08:00', 'Early'],
      ['21:00', 'Late'],
    ])
    expect(timeline[1].target).toEqual({ type: 'event', id: early.id })
  })
})
