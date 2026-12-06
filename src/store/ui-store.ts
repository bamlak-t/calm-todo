import { addMonths, addWeeks, startOfMonth } from 'date-fns'
import { create } from 'zustand'

import type { IsoDate } from '@/types'

export type CalendarView = 'month' | 'week'

export type ItemDialogState = { mode: 'create' } | { mode: 'edit'; sessionId: string }

/** Each dialog's payload; `null` means closed. Dialogs can stack (e.g. day detail → edit event). */
export interface DialogState {
  item: ItemDialogState | null
  sessionDetail: string | null
  editEvent: string | null
  moveEvent: string | null
  inboxPicker: string | null
  dayDetail: IsoDate | null
  settings: true | null
}

export type DialogKey = keyof DialogState

interface UiStore {
  viewDate: Date
  view: CalendarView
  dialogs: DialogState
  navigate(direction: -1 | 1): void
  goToToday(): void
  setView(view: CalendarView): void
  openDialog<K extends DialogKey>(key: K, value: NonNullable<DialogState[K]>): void
  closeDialog(key: DialogKey): void
}

const closedDialogs: DialogState = {
  item: null,
  sessionDetail: null,
  editEvent: null,
  moveEvent: null,
  inboxPicker: null,
  dayDetail: null,
  settings: null,
}

export const useUiStore = create<UiStore>()((set) => ({
  viewDate: new Date(),
  view: 'month',
  dialogs: closedDialogs,

  navigate: (direction) =>
    set(({ view, viewDate }) => ({
      // Month steps go via the 1st so e.g. 31 Jan → Feb doesn't overflow into March.
      viewDate:
        view === 'month'
          ? addMonths(startOfMonth(viewDate), direction)
          : addWeeks(viewDate, direction),
    })),

  goToToday: () => set({ viewDate: new Date() }),

  setView: (view) => set({ view }),

  openDialog: (key, value) => set((s) => ({ dialogs: { ...s.dialogs, [key]: value } })),

  closeDialog: (key) => set((s) => ({ dialogs: { ...s.dialogs, [key]: null } })),
}))
