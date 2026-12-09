import { ArrowRight, Pencil, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { formatTime } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { confirmAction } from '@/store/confirm-store'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'
import type { SessionEvent } from '@/types'

import { CategoryBadge, LocationLink } from './event-meta'

interface EventRowProps {
  event: SessionEvent
  /** Inbox items are unplanned, so they can't be ticked off. */
  checkable: boolean
  /** Prefix the date (for sessions spanning several days). */
  showDate: boolean
}

export function EventRow({ event, checkable, showDate }: EventRowProps) {
  const updateEvent = useTodoStore((s) => s.updateEvent)
  const deleteEvent = useTodoStore((s) => s.deleteEvent)
  const openDialog = useUiStore((s) => s.openDialog)

  const time = formatTime(event.event_time)
  const when = [showDate && event.event_date?.slice(5), time].filter(Boolean).join(' ')

  const handleDelete = async () => {
    const confirmed = await confirmAction({
      title: 'Delete event?',
      description: `"${event.title}" will be permanently deleted.`,
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (confirmed) await deleteEvent(event.id)
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-sm border-[1.5px] bg-background px-3 py-2 text-sm max-md:px-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {checkable && (
          <Checkbox
            checked={event.completed}
            onCheckedChange={(checked) => updateEvent(event.id, { completed: checked === true })}
            aria-label={`Mark "${event.title}" as ${event.completed ? 'not done' : 'done'}`}
          />
        )}
        <CategoryBadge category={event.category} />
        <span className={cn('truncate', event.completed && 'text-muted-foreground line-through')}>
          {when && <strong>{when}</strong>}
          {when && ' - '}
          {event.title}
        </span>
        {event.location && <LocationLink location={event.location} />}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="xs"
          title="Move"
          aria-label={`Move "${event.title}"`}
          onClick={() => openDialog('moveEvent', event.id)}
        >
          <ArrowRight />
        </Button>
        <Button
          size="xs"
          title="Edit"
          aria-label={`Edit "${event.title}"`}
          onClick={() => openDialog('editEvent', event.id)}
        >
          <Pencil />
        </Button>
        <Button
          size="xs"
          title="Delete"
          aria-label={`Delete "${event.title}"`}
          onClick={handleDelete}
        >
          <X />
        </Button>
      </div>
    </div>
  )
}
