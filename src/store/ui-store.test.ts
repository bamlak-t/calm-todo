import { beforeEach, describe, expect, it } from 'vitest'

import { toIsoDate } from '@/lib/dates'

import { useUiStore } from './ui-store'

describe('calendar navigation', () => {
  beforeEach(() => useUiStore.setState({ view: 'month', viewDate: new Date(2026, 0, 31) }))

  it('steps months without skipping short ones (regression: 31 Jan → Feb)', () => {
    useUiStore.getState().navigate(1)
    expect(toIsoDate(useUiStore.getState().viewDate).slice(0, 7)).toBe('2026-02')
  })

  it('steps a week at a time in week view (regression)', () => {
    useUiStore.setState({ view: 'week', viewDate: new Date(2026, 6, 15) })
    useUiStore.getState().navigate(-1)
    expect(toIsoDate(useUiStore.getState().viewDate)).toBe('2026-07-08')
  })
})

describe('dialogs', () => {
  it('opens and closes independently so they can stack', () => {
    const { openDialog, closeDialog } = useUiStore.getState()
    openDialog('sessionDetail', 's1')
    openDialog('editEvent', 'e1')
    closeDialog('editEvent')
    expect(useUiStore.getState().dialogs).toMatchObject({ sessionDetail: 's1', editEvent: null })
  })
})
