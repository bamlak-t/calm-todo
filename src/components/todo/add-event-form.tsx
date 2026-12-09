import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_CATEGORY } from '@/lib/constants'
import { toDbTime } from '@/lib/dates'
import { sessionDateBounds } from '@/lib/sessions'
import { useTodoStore } from '@/store/todo-store'
import type { CategoryKey, Session } from '@/types'

import { CategoryPills } from './category-pills'

/** Inline "add event" row at the bottom of each session card. */
export function AddEventForm({ session }: { session: Session }) {
  const createEvent = useTodoStore((s) => s.createEvent)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<CategoryKey>(DEFAULT_CATEGORY)
  const [date, setDate] = useState(session.allocated_date ?? '')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')

  const bounds = sessionDateBounds(session)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return

    void createEvent({
      session_id: session.id,
      title: trimmed,
      category,
      event_date: date || session.allocated_date,
      event_time: toDbTime(time),
      location: location.trim(),
    })
    setTitle('')
    setCategory(DEFAULT_CATEGORY)
    setTime('')
    setLocation('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Add event to ${session.title}`}
      className="mt-2 flex flex-wrap items-center gap-2 max-md:flex-col max-md:items-stretch"
    >
      <Input
        required
        aria-label="Event description"
        placeholder="Event description..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-auto flex-[2_1_180px] text-[0.8rem] max-md:w-full max-md:flex-none"
      />
      <CategoryPills
        value={category}
        onChange={setCategory}
        className="max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-1 max-md:*:px-1.5 max-md:*:py-[3px] max-md:*:text-[0.65rem]"
      />
      <div className="flex items-center gap-2 max-md:w-full max-md:*:min-w-0 max-md:*:flex-1">
        <Input
          type="date"
          aria-label="Date"
          title="Date"
          value={date}
          min={bounds?.min}
          max={bounds?.max}
          onChange={(e) => setDate(e.target.value)}
          className="w-auto text-[0.8rem]"
        />
        <Input
          type="time"
          aria-label="Time"
          title="Time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="w-auto text-[0.8rem]"
        />
      </div>
      <Input
        aria-label="Location link"
        placeholder="Location link..."
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        className="w-auto flex-[1_1_140px] text-[0.8rem] max-md:w-full max-md:flex-none"
      />
      <Button type="submit" size="sm" variant="primary">
        + Add
      </Button>
    </form>
  )
}
