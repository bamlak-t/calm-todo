import { useId, useState, type FormEvent } from 'react'

import { CategoryPills } from '@/components/todo/category-pills'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useDialog } from '@/hooks/use-dialog'
import { formatTime, toDbTime } from '@/lib/dates'
import { sessionDateBounds } from '@/lib/sessions'
import { confirmAction } from '@/store/confirm-store'
import { useTodoStore } from '@/store/todo-store'
import type { Session, SessionEvent } from '@/types'

import { Field, FieldRow, FormActions, MissingItem } from './shared'

export function EditEventDialog() {
  const { open, value, close, onOpenChange } = useDialog('editEvent')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{value && <EditEventBody eventId={value} onDone={close} />}</DialogContent>
    </Dialog>
  )
}

function EditEventBody({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const event = useTodoStore((s) => s.events.find((e) => e.id === eventId))
  const session = useTodoStore((s) => s.sessions.find((x) => x.id === event?.session_id))

  if (!event || !session) return <MissingItem onDone={onDone} />
  return <EditEventForm event={event} session={session} onDone={onDone} />
}

function EditEventForm({
  event,
  session,
  onDone,
}: {
  event: SessionEvent
  session: Session
  onDone: () => void
}) {
  const updateEvent = useTodoStore((s) => s.updateEvent)
  const deleteEvent = useTodoStore((s) => s.deleteEvent)
  const id = useId()

  const [title, setTitle] = useState(event.title)
  const [category, setCategory] = useState(event.category)
  const [date, setDate] = useState(event.event_date ?? session.allocated_date ?? '')
  const [time, setTime] = useState(formatTime(event.event_time))
  const [location, setLocation] = useState(event.location)

  const bounds = sessionDateBounds(session)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return

    void updateEvent(event.id, {
      title: trimmed,
      category,
      event_date: date || session.allocated_date,
      event_time: toDbTime(time),
      location: location.trim(),
    })
    onDone()
  }

  const handleDelete = async () => {
    const confirmed = await confirmAction({
      title: 'Delete event?',
      description: `"${event.title}" will be permanently deleted.`,
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (!confirmed) return
    onDone()
    await deleteEvent(event.id)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Edit Event</DialogTitle>
        <DialogDescription>In {session.title}</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit}>
        <Field label="Description" htmlFor={`${id}-title`}>
          <Input
            id={`${id}-title`}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>

        <Field label="Category">
          <CategoryPills value={category} onChange={setCategory} />
        </Field>

        <FieldRow>
          <Field label="Date" htmlFor={`${id}-date`}>
            <Input
              id={`${id}-date`}
              type="date"
              min={bounds?.min}
              max={bounds?.max}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Time" htmlFor={`${id}-time`}>
            <Input
              id={`${id}-time`}
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </Field>
        </FieldRow>

        <Field label="Location Link" htmlFor={`${id}-location`} className="mb-4">
          <Input
            id={`${id}-location`}
            placeholder="https://..."
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="destructive" onClick={handleDelete} className="mt-4">
            Delete
          </Button>
          <FormActions submitLabel="Save Changes" />
        </div>
      </form>
    </>
  )
}
