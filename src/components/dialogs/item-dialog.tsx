import { useId, useMemo, useState, type FormEvent } from 'react'

import { CategoryPills } from '@/components/todo/category-pills'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useDialog } from '@/hooks/use-dialog'
import { DEFAULT_CATEGORY } from '@/lib/constants'
import { toDbTime } from '@/lib/dates'
import { compareSessions, findInbox, sessionDateBounds } from '@/lib/sessions'
import { useTodoStore } from '@/store/todo-store'
import type { ItemDialogState } from '@/store/ui-store'
import type { CategoryKey, Session } from '@/types'

import { Field, FieldRow, FormActions, MissingItem } from './shared'

type ItemKind = 'session' | 'event'

/** "Create New..." (todo group or todo event) and "Edit Session". */
export function ItemDialog() {
  const { open, value, close, onOpenChange } = useDialog('item')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{value && <ItemDialogBody state={value} onDone={close} />}</DialogContent>
    </Dialog>
  )
}

function ItemDialogBody({ state, onDone }: { state: ItemDialogState; onDone: () => void }) {
  const sessions = useTodoStore((s) => s.sessions)
  const editing = state.mode === 'edit' ? sessions.find((s) => s.id === state.sessionId) : undefined
  const [kind, setKind] = useState<ItemKind>(state.mode === 'edit' ? 'session' : 'event')

  if (state.mode === 'edit' && !editing) {
    return <MissingItem onDone={onDone} />
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing ? 'Edit Session' : 'Create New...'}</DialogTitle>
        <DialogDescription className="sr-only">
          {editing ? 'Update the session details.' : 'Create a todo group or a single todo event.'}
        </DialogDescription>
      </DialogHeader>

      {!editing && (
        <RadioGroup
          aria-label="Item type"
          value={kind}
          onValueChange={(v) => setKind(v as ItemKind)}
          className="mb-4 flex gap-2 rounded-sm border bg-background p-2"
        >
          <KindOption value="session" label="Todo Group" />
          <KindOption value="event" label="Todo Event" />
        </RadioGroup>
      )}

      {kind === 'session' ? (
        <SessionForm session={editing} onDone={onDone} />
      ) : (
        <NewEventForm onDone={onDone} />
      )}
    </>
  )
}

function KindOption({ value, label }: { value: ItemKind; label: string }) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className="flex flex-1 cursor-pointer items-center gap-1.5 text-sm font-semibold"
    >
      <RadioGroupItem id={id} value={value} />
      {label}
    </label>
  )
}

function SessionForm({ session, onDone }: { session?: Session; onDone: () => void }) {
  const createSession = useTodoStore((s) => s.createSession)
  const updateSession = useTodoStore((s) => s.updateSession)
  const id = useId()

  const [title, setTitle] = useState(session?.title ?? '')
  const [rank, setRank] = useState(String(session?.rank ?? 1))
  const [start, setStart] = useState(session?.allocated_date ?? '')
  const [end, setEnd] = useState(session?.end_date ?? session?.allocated_date ?? '')
  const [notes, setNotes] = useState(session?.notes ?? '')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return

    const input = {
      title: trimmed,
      rank: Math.max(1, Math.round(Number(rank)) || 1),
      allocated_date: start || null,
      // An end date only makes sense with a start date; default to a single day.
      end_date: start ? end || start : null,
      notes: notes.trim(),
    }
    void (session ? updateSession(session.id, input) : createSession(input))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Session Title (Grouping)" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          required
          placeholder="Group name..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>

      <FieldRow>
        <Field label="Priority Rank (#)" htmlFor={`${id}-rank`}>
          <Input
            id={`${id}-rank`}
            type="number"
            min={1}
            step={1}
            value={rank}
            onChange={(e) => setRank(e.target.value)}
          />
        </Field>
        <Field label="Start Date" htmlFor={`${id}-start`}>
          <Input
            id={`${id}-start`}
            type="date"
            required={!!end}
            value={start}
            onChange={(e) => {
              setStart(e.target.value)
              if (end && e.target.value > end) setEnd(e.target.value)
            }}
          />
        </Field>
        <Field label="End Date" htmlFor={`${id}-end`}>
          <Input
            id={`${id}-end`}
            type="date"
            min={start || undefined}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </Field>
      </FieldRow>

      <Field label="Session Notes (Optional)" htmlFor={`${id}-notes`} className="mb-4">
        <Textarea
          id={`${id}-notes`}
          placeholder="Add location details or general comments..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>

      <FormActions submitLabel={session ? 'Save Changes' : 'Save Session'} />
    </form>
  )
}

function NewEventForm({ onDone }: { onDone: () => void }) {
  const sessions = useTodoStore((s) => s.sessions)
  const createEvent = useTodoStore((s) => s.createEvent)
  const id = useId()

  const targets = useMemo(() => [...sessions].sort(compareSessions), [sessions])
  const [targetId, setTargetId] = useState(() => findInbox(sessions)?.id ?? targets[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<CategoryKey>(DEFAULT_CATEGORY)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')

  const target = sessions.find((s) => s.id === targetId)
  const bounds = target ? sessionDateBounds(target) : null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || !target) return

    void createEvent({
      session_id: target.id,
      title: trimmed,
      category,
      event_date: date || target.allocated_date,
      event_time: toDbTime(time),
      location: location.trim(),
    })
    onDone()
  }

  return (
    <form onSubmit={handleSubmit}>
      <Field label="Description" htmlFor={`${id}-title`}>
        <Input
          id={`${id}-title`}
          required
          placeholder="Event description..."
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

      <Field label="Target Group" htmlFor={`${id}-target`}>
        <Select value={targetId} onValueChange={setTargetId}>
          <SelectTrigger id={`${id}-target`}>
            <SelectValue placeholder="Choose a group" />
          </SelectTrigger>
          <SelectContent>
            {targets.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Location Link (Optional)" htmlFor={`${id}-location`} className="mb-4">
        <Input
          id={`${id}-location`}
          placeholder="https://..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </Field>

      <FormActions submitLabel="Save Event" disabled={!target} />
    </form>
  )
}
