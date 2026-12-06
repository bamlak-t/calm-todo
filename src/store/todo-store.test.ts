import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

import { saveLocalSnapshot } from '@/data/local-storage'
import { INBOX_TITLE } from '@/lib/constants'
import type { ErrorReporter } from '@/lib/notify'
import { createFakeRemote } from '@/test/fake-remote'
import { makeEvent, makeInbox, makeSession } from '@/test/factories'

import { createTodoStore } from './todo-store'

const sessionInput = {
  title: 'Friday Outing',
  rank: 1,
  allocated_date: '2026-07-03',
  end_date: '2026-07-04',
  notes: '',
}

describe('todo store (Supabase mode)', () => {
  let onError: Mock<ErrorReporter>

  beforeEach(() => {
    onError = vi.fn<ErrorReporter>()
  })

  it('loads from the backend and creates the inbox exactly once', async () => {
    const { remote, db } = createFakeRemote({ sessions: [makeSession({ title: 'Existing' })] })
    const store = createTodoStore({ remote, onError })

    // StrictMode calls effects twice; init must be idempotent.
    await Promise.all([store.getState().init(), store.getState().init()])

    expect(remote.fetchSnapshot).toHaveBeenCalledTimes(1)
    expect(remote.insertSession).toHaveBeenCalledTimes(1)
    expect(db.sessions.filter((s) => s.title === INBOX_TITLE)).toHaveLength(1)
    expect(store.getState()).toMatchObject({ status: 'ready', connected: true })
  })

  it('does not create an inbox when one already exists', async () => {
    const { remote } = createFakeRemote({ sessions: [makeInbox()] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()
    expect(remote.insertSession).not.toHaveBeenCalled()
  })

  it('falls back to cached data without writing when the backend is unreachable', async () => {
    const cached = makeSession({ title: 'Cached' })
    saveLocalSnapshot({ sessions: [cached], events: [] })
    const { remote, control } = createFakeRemote()
    control.failNext = true

    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    expect(store.getState()).toMatchObject({ status: 'ready', connected: false })
    expect(store.getState().sessions).toEqual([cached])
    expect(remote.insertSession).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledOnce()
  })

  it('persists new sessions with a client-generated id (no temp-id reconciliation)', async () => {
    const { remote, db } = createFakeRemote({ sessions: [makeInbox()] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    const created = await store.getState().createSession(sessionInput)

    expect(created?.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(db.sessions.find((s) => s.id === created?.id)).toMatchObject(sessionInput)
    expect(remote.insertSession).toHaveBeenCalledTimes(1)
  })

  it('rolls back optimistic changes and reports when a write fails', async () => {
    const session = makeSession({ title: 'Before' })
    const { remote, control } = createFakeRemote({ sessions: [makeInbox(), session] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    control.failNext = true
    const ok = await store.getState().updateSession(session.id, { title: 'After' })

    expect(ok).toBe(false)
    expect(store.getState().sessions.find((s) => s.id === session.id)?.title).toBe('Before')
    expect(onError).toHaveBeenCalledWith('Could not update the session', expect.any(Error))
  })

  it('deletes a session together with its events', async () => {
    const session = makeSession()
    const event = makeEvent({ session_id: session.id })
    const { remote } = createFakeRemote({ sessions: [makeInbox(), session], events: [event] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    await store.getState().deleteSession(session.id)

    expect(store.getState().events).toEqual([])
    expect(remote.deleteSession).toHaveBeenCalledWith(session.id)
  })

  it('reorders tied sessions and only writes the ranks that changed', async () => {
    const a = makeSession({ rank: 1 })
    const b = makeSession({ rank: 1 })
    const { remote } = createFakeRemote({ sessions: [makeInbox(), a, b] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    await store.getState().reorderSession(b.id, -1, [a.id, b.id])

    const ranks = Object.fromEntries(store.getState().sessions.map((s) => [s.id, s.rank]))
    expect(ranks[b.id]).toBe(1)
    expect(ranks[a.id]).toBe(2)
    // b keeps rank 1 after renumbering, so only a is written.
    expect(remote.updateSession).toHaveBeenCalledTimes(1)
    expect(remote.updateSession).toHaveBeenCalledWith(a.id, { rank: 2 })
  })

  it('snaps an event into the target session range when moving it', async () => {
    const inbox = makeInbox()
    const trip = makeSession({ allocated_date: '2026-07-03', end_date: '2026-07-05' })
    const event = makeEvent({ session_id: inbox.id, event_date: '2026-01-01' })
    const { remote } = createFakeRemote({ sessions: [inbox, trip], events: [event] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    await store.getState().moveEvent(event.id, trip.id)

    expect(remote.updateEvent).toHaveBeenCalledWith(event.id, {
      session_id: trip.id,
      event_date: '2026-07-03',
    })
  })

  it('moves an event into a brand new session', async () => {
    const inbox = makeInbox()
    const event = makeEvent({ session_id: inbox.id, title: 'Cinema' })
    const { remote, db } = createFakeRemote({ sessions: [inbox], events: [event] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()

    await store
      .getState()
      .moveEventToNewSession(event.id, { start: '2026-07-10', end: '2026-07-11' })

    const created = db.sessions.find((s) => s.title === 'Cinema')
    expect(created).toMatchObject({ allocated_date: '2026-07-10', end_date: '2026-07-11' })
    expect(db.events[0]).toMatchObject({ session_id: created?.id, event_date: '2026-07-10' })
  })

  it('mirrors state to localStorage', async () => {
    const { remote } = createFakeRemote({ sessions: [makeInbox()] })
    const store = createTodoStore({ remote, onError })
    await store.getState().init()
    await store.getState().createSession(sessionInput)

    const saved = JSON.parse(localStorage.getItem('calmtodo_sessions') ?? '[]')
    expect(saved.map((s: { title: string }) => s.title)).toContain('Friday Outing')
  })
})

describe('todo store (local-only mode)', () => {
  it('works entirely from localStorage', async () => {
    const store = createTodoStore({ remote: null, onError: vi.fn<ErrorReporter>() })
    await store.getState().init()
    const session = await store.getState().createSession(sessionInput)
    await store.getState().createEvent({
      session_id: session!.id,
      title: 'Dinner',
      category: 'food-drink',
      event_date: '2026-07-03',
      event_time: '18:30:00',
      location: '',
    })

    const reloaded = createTodoStore({ remote: null, onError: vi.fn<ErrorReporter>() })
    await reloaded.getState().init()
    expect(
      reloaded
        .getState()
        .sessions.map((s) => s.title)
        .sort(),
    ).toEqual(['Friday Outing', INBOX_TITLE])
    expect(reloaded.getState().events).toHaveLength(1)
    expect(reloaded.getState().connected).toBe(false)
  })
})
