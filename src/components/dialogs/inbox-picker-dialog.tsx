import { Plus } from 'lucide-react'

import { CategoryBadge, LocationLink } from '@/components/todo/event-meta'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useDialog } from '@/hooks/use-dialog'
import { useEventsBySession } from '@/hooks/use-events-by-session'
import { formatTime } from '@/lib/dates'
import { findInbox } from '@/lib/sessions'
import { useTodoStore } from '@/store/todo-store'

import { MissingItem } from './shared'

/** Pulls loose inbox items into a session. Stays open so several can be added in a row. */
export function InboxPickerDialog() {
  const { open, value, close, onOpenChange } = useDialog('inboxPicker')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{value && <InboxPicker sessionId={value} onDone={close} />}</DialogContent>
    </Dialog>
  )
}

function InboxPicker({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const sessions = useTodoStore((s) => s.sessions)
  const moveEvent = useTodoStore((s) => s.moveEvent)
  const eventsBySession = useEventsBySession()

  const session = sessions.find((s) => s.id === sessionId)
  const inbox = findInbox(sessions)
  if (!session) return <MissingItem onDone={onDone} />

  const items = inbox ? (eventsBySession.get(inbox.id) ?? []) : []

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add from Inbox</DialogTitle>
        <DialogDescription>Move unplanned items into "{session.title}".</DialogDescription>
      </DialogHeader>

      <div className="flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto">
        {items.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">The inbox is empty.</p>
        )}
        {items.map((event) => {
          const time = formatTime(event.event_time)
          return (
            <div
              key={event.id}
              className="flex items-center justify-between gap-2 rounded-sm border-[1.5px] bg-background px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <CategoryBadge category={event.category} className="min-w-0" />
                <span className="truncate">
                  {time && <strong>{time} - </strong>}
                  {event.title}
                </span>
                {event.location && <LocationLink location={event.location} />}
              </div>
              <Button
                size="xs"
                title="Add to session"
                aria-label={`Add "${event.title}" to ${session.title}`}
                onClick={() => moveEvent(event.id, session.id)}
              >
                <Plus />
              </Button>
            </div>
          )
        })}
      </div>
    </>
  )
}
