import { useEffect } from 'react'

import { CalendarSection } from '@/components/calendar/calendar-section'
import { ConfirmDialog } from '@/components/dialogs/confirm-dialog'
import { DayDetailDialog } from '@/components/dialogs/day-detail-dialog'
import { EditEventDialog } from '@/components/dialogs/edit-event-dialog'
import { InboxPickerDialog } from '@/components/dialogs/inbox-picker-dialog'
import { ItemDialog } from '@/components/dialogs/item-dialog'
import { MoveEventDialog } from '@/components/dialogs/move-event-dialog'
import { SessionDetailDialog } from '@/components/dialogs/session-detail-dialog'
import { SettingsDialog } from '@/components/dialogs/settings-dialog'
import { Header } from '@/components/layout/header'
import { TodoDrawer } from '@/components/todo/todo-drawer'
import { Toaster } from '@/components/ui/sonner'
import { useCalendarStore } from '@/store/calendar-store'
import { useTodoStore } from '@/store/todo-store'

export function App() {
  useEffect(() => {
    void useTodoStore.getState().init()
    void useCalendarStore.getState().init()
  }, [])

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1400px] p-5 max-md:p-2.5">
        <CalendarSection />
      </main>
      <TodoDrawer />

      {/* Order matters: later dialogs stack above earlier ones when opened from them. */}
      <DayDetailDialog />
      <SessionDetailDialog />
      <InboxPickerDialog />
      <ItemDialog />
      <MoveEventDialog />
      <EditEventDialog />
      <SettingsDialog />
      <ConfirmDialog />
      <Toaster />
    </>
  )
}
