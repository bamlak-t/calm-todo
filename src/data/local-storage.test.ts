import { describe, expect, it } from 'vitest'

import { loadLocalSnapshot, saveLocalSnapshot } from './local-storage'

describe('local snapshot', () => {
  it("reads the original app's nested format and fills in defaults", () => {
    localStorage.setItem(
      'calmtodo_sessions',
      JSON.stringify([
        {
          id: 's-1700000000000',
          title: 'Friday Outing',
          rank: 1,
          allocated_date: '2026-07-03',
          completed: false,
          notes: '',
          events: [
            {
              id: 'e-1700000000001',
              title: 'Dinner',
              category: 'food-drink',
              event_time: '18:30:00',
              location: '',
              completed: false,
            },
            { id: 'e-2', title: 'Mystery', category: 'not-a-category' },
          ],
        },
      ]),
    )

    const snapshot = loadLocalSnapshot()
    expect(snapshot?.sessions[0]).toMatchObject({ id: 's-1700000000000', end_date: null })
    expect(snapshot?.events).toHaveLength(2)
    expect(snapshot?.events[0]).toMatchObject({ session_id: 's-1700000000000', event_date: null })
    expect(snapshot?.events[1].category).toBe('general')
  })

  it('round-trips', () => {
    saveLocalSnapshot({
      sessions: [
        {
          id: 'a',
          title: 'A',
          rank: 1,
          allocated_date: null,
          end_date: null,
          completed: false,
          notes: '',
          created_at: '',
        },
      ],
      events: [],
    })
    expect(loadLocalSnapshot()?.sessions.map((s) => s.id)).toEqual(['a'])
  })

  it('ignores corrupt data', () => {
    localStorage.setItem('calmtodo_sessions', '{not json')
    expect(loadLocalSnapshot()).toBeNull()
  })
})
