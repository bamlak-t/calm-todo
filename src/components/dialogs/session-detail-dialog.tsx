import { Check, Clock, Inbox, Pencil, Plus } from 'lucide-react'

import { CategoryBadge, LocationLink } from '@/components/todo/event-meta'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { useDialog } from '@/hooks/use-dialog'
import { useEventsBySession } from '@/hooks/use-events-by-session'
import { formatDateRange, formatTime } from '@/lib/dates'
import { findInbox, isInbox } from '@/lib/sessions'
import { cn } from '@/lib/utils'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'

import { MissingItem } from './shared'

/**
 * Opened from a session chip on the calendar: shows the session's events with quick actions
 * (tick off, edit, send back to the inbox, pull in items from the inbox).
 */
export function SessionDetailDialog() {
  const { open, value, close, onOpenChange } = useDialog('sessionDetail')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px]">
        {value && <SessionDetail sessionId={value} onDone={close} />}
      </DialogContent>
    </Dialog>
  )
}

function SessionDetail({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const sessions = useTodoStore((s) => s.sessions)
  const updateSession = useTodoStore((s) => s.updateSession)
  const updateEvent = useTodoStore((s) => s.updateEvent)
  const moveEvent = useTodoStore((s) => s.moveEvent)
  const openDialog = useUiStore((s) => s.openDialog)
  const eventsBySession = useEventsBySession()

  const session = sessions.find((s) => s.id === sessionId)
  if (!session) return <MissingItem onDone={onDone} />

  const events = eventsBySession.get(session.id) ?? []
  const inbox = findInbox(sessions)
  const inboxCount =
    inbox && inbox.id !== session.id ? (eventsBySession.get(inbox.id)?.length ?? 0) : 0
  const editable = !isInbox(session)

  return (
    <>
      <DialogHeader>
        <DialogTitle className={cn(session.completed && 'line-through')}>
          {session.title}
        </DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-2">
            {session.allocated_date ? (
              <Badge variant="green">
                {formatDateRange(session.allocated_date, session.end_date)}
              </Badge>
            ) : (
              <Badge variant="orange">Unallocated</Badge>
            )}
            {editable && (
              <button
                type="button"
                onClick={() => updateSession(session.id, { completed: !session.completed })}
                title={session.completed ? 'Mark as pending' : 'Mark as done'}
                className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Badge variant={session.completed ? 'green' : 'default'}>
                  {session.completed ? <Check /> : <Clock />}
                  {session.completed ? 'Done' : 'Pending'}
                </Badge>
              </button>
            )}
          </div>
        </DialogDescription>
      </DialogHeader>

      {session.notes && (
        <p className="mb-3 text-sm text-muted-foreground">Notes: {session.notes}</p>
      )}

      <div className="flex flex-col gap-1.5">
        {events.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No events in this session yet.
          </p>
        )}
        {events.map((event) => {
          const time = formatTime(event.event_time)
          return (
            <div
              key={event.id}
              className="flex items-center justify-between gap-2 rounded-sm border-[1.5px] bg-background px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Checkbox
                  checked={event.completed}
                  onCheckedChange={(checked) =>
                    updateEvent(event.id, { completed: checked === true })
                  }
                  aria-label={`Mark "${event.title}" as ${event.completed ? 'not done' : 'done'}`}
                />
                <CategoryBadge category={event.category} className="min-w-0" />
                <span
                  className={cn(
                    'truncate',
                    event.completed && 'text-muted-foreground line-through',
                  )}
                >
                  {time && <strong>{time} - </strong>}
                  {event.title}
                </span>
                {event.location && <LocationLink location={event.location} />}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="xs"
                  title="Edit"
                  aria-label={`Edit "${event.title}"`}
                  onClick={() => openDialog('editEvent', event.id)}
                >
                  <Pencil />
                </Button>
                {inbox && editable && (
                  <Button
                    size="xs"
                    title="Move to Inbox"
                    aria-label={`Move "${event.title}" to the inbox`}
                    onClick={() => moveEvent(event.id, inbox.id)}
                  >
                    <Inbox />
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {editable && (
        <DialogFooter className="justify-between">
          <Button
            disabled={inboxCount === 0}
            title={inboxCount === 0 ? 'The inbox is empty' : undefined}
            onClick={() => openDialog('inboxPicker', session.id)}
          >
            <Plus /> Add from Inbox ({inboxCount})
          </Button>
          <Button
            variant="primary"
            onClick={() => openDialog('item', { mode: 'edit', sessionId: session.id })}
          >
            Edit Session
          </Button>
        </DialogFooter>
      )}
    </>
  )
}
