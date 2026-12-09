import { useId, useMemo, useState, type FormEvent } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useDialog } from '@/hooks/use-dialog'
import { todayIso } from '@/lib/dates'
import { compareSessions } from '@/lib/sessions'
import { useTodoStore } from '@/store/todo-store'
import type { SessionEvent } from '@/types'

import { Field, FieldRow, FormActions, MissingItem } from './shared'

const CREATE_OWN = '__create_own__'

export function MoveEventDialog() {
  const { open, value, close, onOpenChange } = useDialog('moveEvent')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{value && <MoveEventBody eventId={value} onDone={close} />}</DialogContent>
    </Dialog>
  )
}

function MoveEventBody({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const event = useTodoStore((s) => s.events.find((e) => e.id === eventId))
  if (!event) return <MissingItem onDone={onDone} />
  return <MoveEventForm event={event} onDone={onDone} />
}

function MoveEventForm({ event, onDone }: { event: SessionEvent; onDone: () => void }) {
  const sessions = useTodoStore((s) => s.sessions)
  const moveEvent = useTodoStore((s) => s.moveEvent)
  const moveEventToNewSession = useTodoStore((s) => s.moveEventToNewSession)
  const id = useId()

  const targets = useMemo(
    () => sessions.filter((s) => s.id !== event.session_id).sort(compareSessions),
    [sessions, event.session_id],
  )
  const [target, setTarget] = useState(targets[0]?.id ?? CREATE_OWN)
  const [start, setStart] = useState(todayIso())
  const [end, setEnd] = useState(todayIso())

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void (target === CREATE_OWN
      ? moveEventToNewSession(event.id, { start, end: end || start })
      : moveEvent(event.id, target))
    onDone()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Move Event</DialogTitle>
        <DialogDescription>Choose where "{event.title}" should go.</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit}>
        <Field label="Select Destination Session:" className="mb-4">
          <RadioGroup
            aria-label="Destination session"
            value={target}
            onValueChange={setTarget}
            className="mt-1 max-h-[300px] overflow-y-auto"
          >
            {targets.map((session) => (
              <Option
                key={session.id}
                id={`${id}-${session.id}`}
                value={session.id}
                label={session.title}
              />
            ))}
            <Option id={`${id}-own`} value={CREATE_OWN} label="Create own session" />
          </RadioGroup>
        </Field>

        {target === CREATE_OWN && (
          <FieldRow>
            <Field label="Start Date" htmlFor={`${id}-start`}>
              <Input
                id={`${id}-start`}
                type="date"
                required
                value={start}
                onChange={(e) => {
                  setStart(e.target.value)
                  if (end < e.target.value) setEnd(e.target.value)
                }}
              />
            </Field>
            <Field label="End Date" htmlFor={`${id}-end`}>
              <Input
                id={`${id}-end`}
                type="date"
                min={start}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </Field>
          </FieldRow>
        )}

        <FormActions submitLabel="Move" />
      </form>
    </>
  )
}

function Option({ id, value, label }: { id: string; value: string; label: string }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center gap-2 rounded-md border bg-background p-2 font-medium"
    >
      <RadioGroupItem id={id} value={value} />
      <span className="truncate">{label}</span>
    </label>
  )
}
