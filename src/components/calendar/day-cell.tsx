import type { CSSProperties, MouseEvent, ReactNode } from 'react'

import { CATEGORIES } from '@/lib/constants'
import { formatLongDate, formatTime, type CalendarDay } from '@/lib/dates'
import type { CalendarItem } from '@/lib/sessions'
import { cn } from '@/lib/utils'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'

interface DayCellProps {
  day: CalendarDay
  isToday: boolean
  /** Week view: taller cells whose event list grows instead of scrolling early. */
  tall: boolean
  items: CalendarItem[]
}

export function DayCell({ day, isToday, tall, items }: DayCellProps) {
  const openDialog = useUiStore((s) => s.openDialog)
  const interactive = day.inCurrentMonth
  const openDay = () => openDialog('dayDetail', day.date)

  return (
    // Clicking anywhere in the cell is a mouse shortcut; keyboard users get the day-number button.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      data-date={day.date}
      onClick={interactive ? openDay : undefined}
      className={cn(
        'relative flex min-h-[110px] min-w-0 flex-col rounded-md border-2 bg-card p-1.5 transition-all duration-150 max-md:min-h-20 max-md:p-1',
        interactive && 'cursor-pointer hover:border-foreground hover:bg-background',
        !day.inCurrentMonth && 'bg-background opacity-40',
        isToday && 'border-[2.5px] border-foreground',
        tall && 'min-h-60 max-md:min-h-60',
      )}
    >
      {interactive ? (
        <button
          type="button"
          aria-label={`Open ${formatLongDate(day.date)}`}
          onClick={(e) => {
            e.stopPropagation()
            openDay()
          }}
          className={cn(dayNumberClasses, isToday && 'bg-foreground text-background')}
        >
          {day.dayOfMonth}
        </button>
      ) : (
        <span className={dayNumberClasses}>{day.dayOfMonth}</span>
      )}

      {items.length > 0 && (
        <div
          className={cn(
            'flex scrollbar-slim flex-col gap-1 overflow-y-auto max-md:scrollbar-none',
            tall ? 'flex-1' : 'max-h-20 max-md:max-h-15',
          )}
        >
          {items.map((item) => (
            <CalendarChip key={itemKey(item)} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

const dayNumberClasses =
  'mb-1 flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[0.9rem] font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:size-5 max-md:text-[0.8rem]'

function itemKey(item: CalendarItem): string {
  if (item.kind === 'session') return `s-${item.session.id}`
  if (item.kind === 'event') return `e-${item.event.id}`
  return `x-${item.event.calendarId}-${item.event.summary}`
}

function CalendarChip({ item }: { item: CalendarItem }) {
  const openDialog = useUiStore((s) => s.openDialog)
  const eventCount = useTodoStore((s) =>
    item.kind === 'session' ? s.events.filter((e) => e.session_id === item.session.id).length : 0,
  )

  if (item.kind === 'external') {
    return (
      <Chip className="bg-accent-green" title={item.event.summary}>
        Ext: {item.event.calendarName}: {item.event.summary}
      </Chip>
    )
  }

  if (item.kind === 'session') {
    const { session } = item
    return (
      <Chip
        className="bg-accent-yellow"
        completed={session.completed}
        title={`${session.title} (${eventCount} events)`}
        onClick={() => openDialog('sessionDetail', session.id)}
      >
        S: {session.title}
      </Chip>
    )
  }

  const { event } = item
  const time = formatTime(event.event_time)
  return (
    <Chip
      style={{ background: CATEGORIES[event.category].color }}
      completed={event.completed}
      title={`${time ? `${time} ` : ''}${event.title} (${item.session.title})`}
      onClick={() => openDialog('editEvent', event.id)}
    >
      {time && `${time} `}
      {event.title}
    </Chip>
  )
}

interface ChipProps {
  children: ReactNode
  title: string
  className?: string
  style?: CSSProperties
  completed?: boolean
  onClick?: () => void
}

function Chip({ children, title, className, style, completed, onClick }: ChipProps) {
  const classes = cn(
    'block w-full shrink-0 truncate rounded-sm border-[1.5px] px-1.5 py-[3px] text-left font-sans text-[0.72rem] font-semibold text-badge max-md:min-h-5 max-md:px-1 max-md:py-0.5 max-md:text-[0.65rem]',
    completed && 'line-through opacity-60',
    className,
  )

  if (!onClick) {
    return (
      <div className={classes} style={style} title={title}>
        {children}
      </div>
    )
  }

  return (
    <button
      type="button"
      className={cn(
        classes,
        'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
      style={style}
      title={title}
      onClick={(e: MouseEvent) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
