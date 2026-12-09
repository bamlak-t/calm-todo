import { describe, expect, it, vi } from 'vitest'

import type { ErrorReporter } from '@/lib/notify'
import { createFakeRemote } from '@/test/fake-remote'
import type { ExternalCalendar } from '@/types'

import { createCalendarStore } from './calendar-store'

const work: ExternalCalendar = {
  id: 'c1',
  name: 'Work',
  type: 'google',
  url: 'https://example.com/work.ics',
  color: '#3b82f6',
  active: true,
}

describe('calendar store', () => {
  it('loads calendars and their events', async () => {
    const { remote, control } = createFakeRemote({ calendars: [work] })
    control.calendarEvents = [
      {
        summary: 'Standup',
        date: '2026-07-04',
        calendarId: 'c1',
        calendarName: 'Work',
        source: 'google',
      },
    ]
    const store = createCalendarStore({ remote, onError: vi.fn<ErrorReporter>() })
    await store.getState().init()

    expect(store.getState().calendars).toEqual([work])
    expect(store.getState().externalEvents).toHaveLength(1)
  })

  it("removes a deleted calendar's events immediately (regression)", async () => {
    const { remote, control } = createFakeRemote({ calendars: [work] })
    control.calendarEvents = [
      {
        summary: 'Standup',
        date: '2026-07-04',
        calendarId: 'c1',
        calendarName: 'Work',
        source: 'google',
      },
    ]
    const store = createCalendarStore({ remote, onError: vi.fn<ErrorReporter>() })
    await store.getState().init()

    await store.getState().deleteCalendar('c1')

    expect(store.getState().calendars).toEqual([])
    expect(store.getState().externalEvents).toEqual([])
  })

  it('reports feeds that fail to sync without dropping the others', async () => {
    const home = { ...work, id: 'c2', name: 'Home' }
    const { remote, control } = createFakeRemote({ calendars: [work, home] })
    control.calendarEvents = [
      {
        summary: 'Gym',
        date: '2026-07-04',
        calendarId: 'c2',
        calendarName: 'Home',
        source: 'google',
      },
    ]
    remote.fetchCalendarEvents.mockImplementationOnce(async () => {
      throw new Error('HTTP 500')
    })
    const onError = vi.fn<ErrorReporter>()
    const store = createCalendarStore({ remote, onError })
    await store.getState().init()

    expect(store.getState().externalEvents.map((e) => e.summary)).toEqual(['Gym'])
    expect(onError).toHaveBeenCalledWith("Couldn't sync Work", expect.any(Error))
  })

  it('is unavailable without a backend', async () => {
    const store = createCalendarStore({ remote: null, onError: vi.fn<ErrorReporter>() })
    await store.getState().init()
    expect(store.getState().available).toBe(false)
    expect(await store.getState().addCalendar({ name: 'x', type: 'apple', url: 'https://x' })).toBe(
      false,
    )
  })
})
