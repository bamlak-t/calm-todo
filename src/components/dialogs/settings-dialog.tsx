import { useId, useState, type FormEvent } from 'react'
import { RefreshCw, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useDialog } from '@/hooks/use-dialog'
import { useTheme } from '@/hooks/use-theme'
import { CALENDAR_PROVIDERS } from '@/lib/constants'
import { useCalendarStore } from '@/store/calendar-store'
import { useTodoStore } from '@/store/todo-store'
import type { CalendarProvider } from '@/types'

export function SettingsDialog() {
  const { open, onOpenChange } = useDialog('settings')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription className="sr-only">
            Appearance and calendar integration.
          </DialogDescription>
        </DialogHeader>

        <AppearanceSection />
        <CalendarSection />

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="primary">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SectionHeading({ children }: { children: string }) {
  return <h4 className="mb-3 border-b pb-1 text-base">{children}</h4>
}

function AppearanceSection() {
  const toggleTheme = useTheme((s) => s.toggleTheme)
  const connected = useTodoStore((s) => s.connected)
  const available = useCalendarStore((s) => s.available)

  return (
    <section className="mb-6">
      <SectionHeading>Appearance</SectionHeading>
      <Button onClick={toggleTheme}>Toggle Dark Mode</Button>
      <p className="mt-3 text-xs text-muted-foreground">
        Storage:{' '}
        {!available
          ? 'local-only mode (data is saved in this browser).'
          : connected
            ? 'synced with Supabase.'
            : 'offline (showing cached data; changes may fail to save).'}
      </p>
    </section>
  )
}

function CalendarSection() {
  const { available, calendars, addCalendar, deleteCalendar, refresh } = useCalendarStore()
  const id = useId()

  const [name, setName] = useState('')
  const [type, setType] = useState<CalendarProvider>('google')
  const [url, setUrl] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await addCalendar({ name: name.trim(), type, url: url.trim() })
    if (ok) {
      setName('')
      setUrl('')
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  return (
    <section className="mb-4">
      <SectionHeading>Calendar Integration</SectionHeading>

      {!available ? (
        <p className="text-sm text-muted-foreground">
          External calendars are fetched through the Supabase <code>ical-proxy</code> function, so
          they need a Supabase connection. Set <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to enable them.
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            Add private <code>.ics</code> or iCal feed links below.
          </p>

          <form onSubmit={handleSubmit} className="mb-4 flex flex-wrap gap-2 max-md:flex-col">
            <Input
              required
              aria-label="Calendar name"
              placeholder="Calendar Name (e.g. Work)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-auto min-w-[140px] flex-1 max-md:w-full"
            />
            <Select value={type} onValueChange={(v) => setType(v as CalendarProvider)}>
              <SelectTrigger
                id={`${id}-type`}
                aria-label="Calendar type"
                className="w-auto max-md:w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CALENDAR_PROVIDERS).map(([key, provider]) => (
                  <SelectItem key={key} value={key}>
                    {provider.label} Cal
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              required
              type="url"
              aria-label="Calendar feed URL"
              placeholder="https://... / webcal://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-auto min-w-[200px] flex-2 max-md:w-full"
            />
            <Button type="submit" variant="accent">
              + Connect
            </Button>
          </form>

          <div className="mb-2 flex items-center justify-between">
            <h5 className="font-mono text-sm font-bold">Connected Calendars:</h5>
            {calendars.length > 0 && (
              <Button
                size="xs"
                onClick={handleRefresh}
                disabled={refreshing}
                title="Refresh events"
              >
                <RefreshCw className={refreshing ? 'animate-spin' : undefined} /> Sync
              </Button>
            )}
          </div>

          <ul className="flex max-h-[150px] flex-col gap-2 overflow-y-auto">
            {calendars.length === 0 && (
              <li className="text-[0.8rem] text-muted-foreground">
                No external calendars connected yet.
              </li>
            )}
            {calendars.map((calendar) => (
              <li
                key={calendar.id}
                className="flex items-center justify-between rounded-sm border-[1.5px] bg-background px-3 py-2 text-[0.85rem]"
              >
                <strong className="truncate">
                  {CALENDAR_PROVIDERS[calendar.type].label}: {calendar.name}
                </strong>
                <Button
                  size="sm"
                  variant="destructive"
                  aria-label={`Remove ${calendar.name}`}
                  onClick={() => deleteCalendar(calendar.id)}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
