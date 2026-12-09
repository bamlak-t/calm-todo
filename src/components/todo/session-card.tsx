import { ChevronDown, ChevronUp, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateRange } from '@/lib/dates'
import { isInbox, isSessionComplete } from '@/lib/sessions'
import { cn } from '@/lib/utils'
import { confirmAction } from '@/store/confirm-store'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'
import type { Session, SessionEvent } from '@/types'

import { AddEventForm } from './add-event-form'
import { EventRow } from './event-row'

interface SessionCardProps {
  session: Session
  events: SessionEvent[]
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (direction: -1 | 1) => void
}

export function SessionCard({ session, events, canMoveUp, canMoveDown, onMove }: SessionCardProps) {
  const deleteSession = useTodoStore((s) => s.deleteSession)
  const openDialog = useUiStore((s) => s.openDialog)

  const inbox = isInbox(session)
  const complete = isSessionComplete(session, events)
  const doneCount = events.filter((e) => e.completed).length
  const multiDay = !!session.end_date && session.end_date !== session.allocated_date

  const handleDelete = async () => {
    const confirmed = await confirmAction({
      title: 'Delete session?',
      description: `"${session.title}" and its ${events.length} event(s) will be permanently deleted.`,
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (confirmed) await deleteSession(session.id)
  }

  return (
    <article className="rounded-md border-[2.5px] bg-card px-4 py-3.5 shadow-hard-sm transition-shadow duration-150 hover:shadow-hard-md max-md:p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3 max-md:flex-col max-md:items-start max-md:gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <h4 className={cn('text-[1.05rem]', complete && 'text-muted-foreground line-through')}>
            {session.title}
          </h4>
          {!inbox &&
            (session.allocated_date ? (
              <Badge variant="green">
                {formatDateRange(session.allocated_date, session.end_date)}
              </Badge>
            ) : (
              <Badge variant="orange">Unallocated</Badge>
            ))}
        </div>

        {!inbox && (
          <div className="flex items-center gap-1.5 max-md:w-full">
            <Button
              size="sm"
              title="Move Up"
              aria-label={`Move "${session.title}" up`}
              disabled={!canMoveUp}
              onClick={() => onMove(-1)}
            >
              <ChevronUp />
            </Button>
            <Button
              size="sm"
              title="Move Down"
              aria-label={`Move "${session.title}" down`}
              disabled={!canMoveDown}
              onClick={() => onMove(1)}
            >
              <ChevronDown />
            </Button>
            <Button
              size="sm"
              onClick={() => openDialog('item', { mode: 'edit', sessionId: session.id })}
            >
              Edit
            </Button>
            <Button
              size="sm"
              variant="destructive"
              title="Delete"
              aria-label={`Delete "${session.title}"`}
              onClick={handleDelete}
            >
              <X />
            </Button>
          </div>
        )}
      </div>

      {session.notes && (
        <p className="mt-1.5 text-[0.8rem] text-muted-foreground">Notes: {session.notes}</p>
      )}

      <div className="mt-3 flex flex-col gap-2 border-t-[1.5px] border-dashed pt-2.5">
        <span className="mb-1 font-mono text-[0.78rem] font-bold">
          Events ({doneCount}/{events.length})
        </span>

        {events.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {events.map((event) => (
              <EventRow key={event.id} event={event} checkable={!inbox} showDate={multiDay} />
            ))}
          </div>
        )}

        {/* Re-keyed on date changes so the default date follows the session. */}
        <AddEventForm key={`${session.allocated_date}-${session.end_date}`} session={session} />
      </div>
    </article>
  )
}
