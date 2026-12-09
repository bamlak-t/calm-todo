import { useMemo } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useDialog } from '@/hooks/use-dialog'
import { useEventsBySession } from '@/hooks/use-events-by-session'
import { formatLongDate } from '@/lib/dates'
import { safeHref } from '@/lib/links'
import { buildDayTimeline, type TimelineEntry } from '@/lib/sessions'
import { cn } from '@/lib/utils'
import { useCalendarStore } from '@/store/calendar-store'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'
import type { IsoDate } from '@/types'

export function DayDetailDialog() {
  const { open, value, onOpenChange } = useDialog('dayDetail')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{value && <DayTimeline date={value} />}</DialogContent>
    </Dialog>
  )
}

function DayTimeline({ date }: { date: IsoDate }) {
  const sessions = useTodoStore((s) => s.sessions)
  const externalEvents = useCalendarStore((s) => s.externalEvents)
  const eventsBySession = useEventsBySession()

  const entries = useMemo(
    () => buildDayTimeline(date, sessions, eventsBySession, externalEvents),
    [date, sessions, eventsBySession, externalEvents],
  )

  return (
    <>
      <DialogHeader>
        <DialogTitle>{formatLongDate(date)}</DialogTitle>
        <DialogDescription className="sr-only">Everything planned for this day.</DialogDescription>
      </DialogHeader>

      <div className="max-h-[60vh] overflow-y-auto py-2">
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nothing planned for this day.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {entries.map((entry) => (
              <TimelineRow key={entry.key} entry={entry} />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function TimelineRow({ entry }: { entry: TimelineEntry }) {
  const openDialog = useUiStore((s) => s.openDialog)
  const href = safeHref(entry.location)
  const { target } = entry

  const content = (
    <>
      <span className="min-w-[50px] pt-0.5 font-mono text-[0.85rem] font-bold text-muted-foreground">
        {entry.time || 'All day'}
      </span>
      <span className="min-h-9 w-1 shrink-0 rounded-xs" style={{ background: entry.color }} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] font-semibold">{entry.title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{entry.subtitle}</span>
      </span>
    </>
  )
  const rowClasses = cn(
    'flex w-full items-start gap-3 px-2 py-2.5 text-left',
    entry.completed && 'line-through opacity-60',
  )

  return (
    <li className="flex items-start border-b">
      {target ? (
        <button
          type="button"
          className={cn(
            rowClasses,
            'rounded-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
          )}
          onClick={() =>
            target.type === 'event'
              ? openDialog('editEvent', target.id)
              : openDialog('sessionDetail', target.id)
          }
        >
          {content}
        </button>
      ) : (
        <div className={rowClasses}>{content}</div>
      )}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-2 py-2.5 text-xs font-semibold text-blue-600 no-underline hover:underline dark:text-blue-400"
        >
          Map
        </a>
      )}
    </li>
  )
}
