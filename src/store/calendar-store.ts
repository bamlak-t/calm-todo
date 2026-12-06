import { create } from 'zustand'

import { loadLocalCalendars, saveLocalCalendars } from '@/data/local-storage'
import { remoteRepository, type RemoteRepository } from '@/data/remote'
import { CALENDAR_PROVIDERS } from '@/lib/constants'
import { notifyError, type ErrorReporter } from '@/lib/notify'
import { createId } from '@/lib/utils'
import type { CalendarInput, ExternalCalendar, ExternalEvent } from '@/types'

export interface CalendarStore {
  /** External calendars need the Supabase `ical-proxy` function, so they require a backend. */
  available: boolean
  calendars: ExternalCalendar[]
  externalEvents: ExternalEvent[]
  init(): Promise<void>
  refresh(): Promise<void>
  addCalendar(input: CalendarInput): Promise<boolean>
  deleteCalendar(id: string): Promise<boolean>
}

interface CalendarStoreDeps {
  remote: RemoteRepository | null
  onError: ErrorReporter
}

export function createCalendarStore({ remote, onError }: CalendarStoreDeps) {
  let initialization: Promise<void> | null = null

  const store = create<CalendarStore>()((set, get) => {
    async function load() {
      set({ calendars: loadLocalCalendars() })
      if (!remote) return
      try {
        set({ calendars: await remote.fetchCalendars() })
      } catch (error) {
        onError("Couldn't load your connected calendars", error)
      }
      await get().refresh()
    }

    return {
      available: remote !== null,
      calendars: [],
      externalEvents: [],

      init() {
        initialization ??= load()
        return initialization
      },

      async refresh() {
        if (!remote) return
        const active = get().calendars.filter((c) => c.active)
        const results = await Promise.allSettled(active.map((c) => remote.fetchCalendarEvents(c)))

        const failed = active.filter((_, i) => results[i].status === 'rejected')
        if (failed.length > 0) {
          const firstError = results.find((r) => r.status === 'rejected')?.reason
          onError(`Couldn't sync ${failed.map((c) => c.name).join(', ')}`, firstError)
        }

        set({
          externalEvents: results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])),
        })
      },

      async addCalendar(input) {
        if (!remote) return false
        const calendar: ExternalCalendar = {
          id: createId(),
          ...input,
          color: CALENDAR_PROVIDERS[input.type].color,
          active: true,
        }

        const previous = get().calendars
        set({ calendars: [...previous, calendar] })
        try {
          await remote.insertCalendar(calendar)
        } catch (error) {
          set({ calendars: previous })
          onError('Could not connect the calendar', error)
          return false
        }

        try {
          const events = await remote.fetchCalendarEvents(calendar)
          set((s) => ({ externalEvents: [...s.externalEvents, ...events] }))
        } catch (error) {
          onError(`Connected ${calendar.name}, but couldn't load its events`, error)
        }
        return true
      },

      async deleteCalendar(id) {
        const previous = { calendars: get().calendars, externalEvents: get().externalEvents }
        set({
          calendars: previous.calendars.filter((c) => c.id !== id),
          externalEvents: previous.externalEvents.filter((e) => e.calendarId !== id),
        })
        if (!remote) return true
        try {
          await remote.deleteCalendar(id)
          return true
        } catch (error) {
          set(previous)
          onError('Could not remove the calendar', error)
          return false
        }
      },
    }
  })

  store.subscribe((state, previous) => {
    if (state.calendars !== previous.calendars) saveLocalCalendars(state.calendars)
  })

  return store
}

export const useCalendarStore = createCalendarStore({
  remote: remoteRepository,
  onError: notifyError,
})
