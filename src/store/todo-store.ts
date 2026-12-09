import { create } from 'zustand'

import { loadLocalSnapshot, saveLocalSnapshot } from '@/data/local-storage'
import { remoteRepository, type RemoteRepository } from '@/data/remote'
import { INBOX_NOTES, INBOX_RANK, INBOX_TITLE } from '@/lib/constants'
import { notifyError, type ErrorReporter } from '@/lib/notify'
import { computeReorder, dateForSession, findInbox } from '@/lib/sessions'
import { createId } from '@/lib/utils'
import type {
  EventInput,
  EventPatch,
  IsoDate,
  Session,
  SessionEvent,
  SessionInput,
  SessionPatch,
  TodoSnapshot,
} from '@/types'

export interface TodoState extends TodoSnapshot {
  status: 'loading' | 'ready'
  /** Whether the last load from Supabase succeeded. Always false in local-only mode. */
  connected: boolean
}

export interface TodoActions {
  init(): Promise<void>
  createSession(input: SessionInput): Promise<Session | null>
  updateSession(id: string, patch: SessionPatch): Promise<boolean>
  deleteSession(id: string): Promise<boolean>
  /** Moves a session one place up (-1) or down (1) relative to the currently visible list. */
  reorderSession(id: string, direction: -1 | 1, visibleIds: readonly string[]): Promise<boolean>
  createEvent(input: EventInput): Promise<SessionEvent | null>
  updateEvent(id: string, patch: EventPatch): Promise<boolean>
  deleteEvent(id: string): Promise<boolean>
  moveEvent(eventId: string, targetSessionId: string): Promise<boolean>
  moveEventToNewSession(eventId: string, range: { start: IsoDate; end: IsoDate }): Promise<boolean>
}

export type TodoStore = TodoState & TodoActions

interface TodoStoreDeps {
  remote: RemoteRepository | null
  onError: ErrorReporter
}

const now = () => new Date().toISOString()

const replaceById = <T extends { id: string }>(
  items: T[],
  id: string,
  patch: Partial<NoInfer<T>>,
): T[] => items.map((item) => (item.id === id ? { ...item, ...patch } : item))

export function createTodoStore({ remote, onError }: TodoStoreDeps) {
  let initialization: Promise<void> | null = null

  const store = create<TodoStore>()((set, get) => {
    /**
     * Applies a change optimistically, then persists it. If persisting fails the previous state is
     * restored and the error is reported. Returns whether the change stuck.
     */
    async function commit(
      failureMessage: string,
      apply: (state: TodoSnapshot) => Partial<TodoSnapshot>,
      persist: (remote: RemoteRepository) => Promise<unknown>,
    ): Promise<boolean> {
      const previous = { sessions: get().sessions, events: get().events }
      set(apply(previous))
      if (!remote) return true
      try {
        await persist(remote)
        return true
      } catch (error) {
        set(previous)
        onError(failureMessage, error)
        return false
      }
    }

    async function ensureInbox() {
      if (findInbox(get().sessions)) return
      const inbox: Session = {
        id: createId(),
        title: INBOX_TITLE,
        rank: INBOX_RANK,
        allocated_date: null,
        end_date: null,
        completed: false,
        notes: INBOX_NOTES,
        created_at: now(),
      }
      await commit(
        'Could not create the inbox',
        (s) => ({ sessions: [...s.sessions, inbox] }),
        (r) => r.insertSession(inbox),
      )
    }

    async function load() {
      const cached = loadLocalSnapshot()
      if (cached) set(cached)

      if (remote) {
        try {
          set({ ...(await remote.fetchSnapshot()), connected: true })
        } catch (error) {
          // Stay on the cached data and don't create anything remotely while offline.
          set({ status: 'ready', connected: false })
          onError("Couldn't reach Supabase. Showing your last saved data.", error)
          return
        }
      }

      set({ status: 'ready' })
      await ensureInbox()
    }

    return {
      status: 'loading',
      connected: false,
      sessions: [],
      events: [],

      init() {
        // Guarded so React StrictMode's double effect can't create two inboxes.
        initialization ??= load()
        return initialization
      },

      async createSession(input) {
        const session: Session = { id: createId(), ...input, completed: false, created_at: now() }
        const ok = await commit(
          'Could not create the session',
          (s) => ({ sessions: [...s.sessions, session] }),
          (r) => r.insertSession(session),
        )
        return ok ? session : null
      },

      updateSession(id, patch) {
        return commit(
          'Could not update the session',
          (s) => ({ sessions: replaceById(s.sessions, id, patch) }),
          (r) => r.updateSession(id, patch),
        )
      },

      deleteSession(id) {
        return commit(
          'Could not delete the session',
          (s) => ({
            sessions: s.sessions.filter((session) => session.id !== id),
            events: s.events.filter((event) => event.session_id !== id),
          }),
          (r) => r.deleteSession(id),
        )
      },

      async reorderSession(id, direction, visibleIds) {
        const changes = computeReorder(get().sessions, id, direction, visibleIds)
        if (changes.length === 0) return false
        const ranks = new Map(changes.map((c) => [c.id, c.rank]))
        return commit(
          'Could not reorder the sessions',
          (s) => ({
            sessions: s.sessions.map((session) =>
              ranks.has(session.id) ? { ...session, rank: ranks.get(session.id)! } : session,
            ),
          }),
          (r) => Promise.all(changes.map((c) => r.updateSession(c.id, { rank: c.rank }))),
        )
      },

      async createEvent(input) {
        const event: SessionEvent = {
          id: createId(),
          ...input,
          completed: false,
          created_at: now(),
        }
        const ok = await commit(
          'Could not add the event',
          (s) => ({ events: [...s.events, event] }),
          (r) => r.insertEvent(event),
        )
        return ok ? event : null
      },

      updateEvent(id, patch) {
        return commit(
          'Could not update the event',
          (s) => ({ events: replaceById(s.events, id, patch) }),
          (r) => r.updateEvent(id, patch),
        )
      },

      deleteEvent(id) {
        return commit(
          'Could not delete the event',
          (s) => ({ events: s.events.filter((event) => event.id !== id) }),
          (r) => r.deleteEvent(id),
        )
      },

      async moveEvent(eventId, targetSessionId) {
        const event = get().events.find((e) => e.id === eventId)
        const target = get().sessions.find((s) => s.id === targetSessionId)
        if (!event || !target || event.session_id === target.id) return false

        const patch: EventPatch = {
          session_id: target.id,
          event_date: dateForSession(event.event_date, target),
        }
        return commit(
          'Could not move the event',
          (s) => ({ events: replaceById(s.events, eventId, patch) }),
          (r) => r.updateEvent(eventId, patch),
        )
      },

      async moveEventToNewSession(eventId, { start, end }) {
        const event = get().events.find((e) => e.id === eventId)
        if (!event) return false

        const session: Session = {
          id: createId(),
          title: event.title,
          rank: 1,
          allocated_date: start,
          end_date: end,
          completed: false,
          notes: '',
          created_at: now(),
        }
        const patch: EventPatch = {
          session_id: session.id,
          event_date: dateForSession(event.event_date, session),
        }
        return commit(
          'Could not move the event',
          (s) => ({
            sessions: [...s.sessions, session],
            events: replaceById(s.events, eventId, patch),
          }),
          async (r) => {
            await r.insertSession(session)
            await r.updateEvent(eventId, patch)
          },
        )
      },
    }
  })

  // Mirror every change to localStorage (source of truth offline, instant-load cache online).
  store.subscribe((state, previous) => {
    if (state.sessions !== previous.sessions || state.events !== previous.events) {
      saveLocalSnapshot(state)
    }
  })

  return store
}

export const useTodoStore = createTodoStore({ remote: remoteRepository, onError: notifyError })
