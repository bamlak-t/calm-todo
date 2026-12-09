import { useMemo } from 'react'

import { useEventsBySession } from '@/hooks/use-events-by-session'
import { getMonthGrid, getWeekGrid, todayIso } from '@/lib/dates'
import { getCalendarItems } from '@/lib/sessions'
import { useCalendarStore } from '@/store/calendar-store'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'

import { DayCell } from './day-cell'

export function CalendarGrid() {
  const viewDate = useUiStore((s) => s.viewDate)
  const view = useUiStore((s) => s.view)
  const sessions = useTodoStore((s) => s.sessions)
  const externalEvents = useCalendarStore((s) => s.externalEvents)
  const eventsBySession = useEventsBySession()

  const days = useMemo(
    () => (view === 'month' ? getMonthGrid(viewDate) : getWeekGrid(viewDate)),
    [view, viewDate],
  )
  const today = todayIso()

  return (
    <div className="grid grid-cols-7 gap-1.5 max-md:gap-1">
      {days.map((day) => (
        <DayCell
          key={day.date}
          day={day}
          isToday={day.date === today}
          tall={view === 'week'}
          items={
            day.inCurrentMonth
              ? getCalendarItems(day.date, sessions, eventsBySession, externalEvents)
              : []
          }
        />
      ))}
    </div>
  )
}
