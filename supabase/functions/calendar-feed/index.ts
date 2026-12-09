// Supabase Edge Function: calendar-feed
// Generates a live .ics calendar feed from your todo_sessions table.
//
// Deploy with:
//   supabase functions deploy calendar-feed --no-verify-jwt --project-ref ipiuhnopkycycirspeky
//
// Then subscribe to this URL in Google/Apple Calendar:
//   https://ipiuhnopkycycirspeky.supabase.co/functions/v1/calendar-feed
//
// Environment: Deno (Supabase Edge Runtime)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

const INBOX_TITLE = 'Inbox (Unplanned)'
const DEFAULT_DURATION_MINS = 60

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch all sessions that have been allocated to a date (the inbox is unplanned by definition).
    const { data: sessions, error: sessErr } = await supabase
      .from('todo_sessions')
      .select('*')
      .not('allocated_date', 'is', null)
      .neq('title', INBOX_TITLE)
      .order('allocated_date', { ascending: true })

    if (sessErr) throw sessErr

    const { data: events, error: evErr } = await supabase.from('session_events').select('*')

    if (evErr) throw evErr

    // Times are stored as local wall-clock times, so they are emitted as "floating" times
    // (no Z / TZID) and the subscribing calendar shows them in its own timezone.
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CalmTodo//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:CalmTodo',
    ]

    const timestamp = formatICSTimestamp(new Date())

    for (const session of sessions || []) {
      const start: string = session.allocated_date
      const end: string = session.end_date || start

      // Parent session as an all-day event spanning its date range (DTEND is exclusive).
      ics.push('BEGIN:VEVENT')
      ics.push(`UID:session-${session.id}@calmtodo`)
      ics.push(`DTSTAMP:${timestamp}`)
      ics.push(`DTSTART;VALUE=DATE:${compactDate(start)}`)
      ics.push(`DTEND;VALUE=DATE:${compactDate(addDays(end, 1))}`)
      ics.push(`SUMMARY:${escapeICS(session.title)}`)
      if (session.notes) {
        ics.push(`DESCRIPTION:${escapeICS(session.notes)}`)
      }
      ics.push(`STATUS:${session.completed ? 'COMPLETED' : 'CONFIRMED'}`)
      ics.push('END:VEVENT')

      const subEvents = (events || []).filter((e) => e.session_id === session.id)
      for (const sub of subEvents) {
        const date: string = sub.event_date || start

        ics.push('BEGIN:VEVENT')
        ics.push(`UID:event-${sub.id}@calmtodo`)
        ics.push(`DTSTAMP:${timestamp}`)

        if (sub.event_time) {
          const startsAt = toLocalDateTime(date, sub.event_time)
          const duration = sub.duration_mins || DEFAULT_DURATION_MINS
          const endsAt = new Date(startsAt.getTime() + duration * 60_000)
          ics.push(`DTSTART:${formatFloating(startsAt)}`)
          ics.push(`DTEND:${formatFloating(endsAt)}`)
        } else {
          ics.push(`DTSTART;VALUE=DATE:${compactDate(date)}`)
          ics.push(`DTEND;VALUE=DATE:${compactDate(addDays(date, 1))}`)
        }

        ics.push(`SUMMARY:${escapeICS(sub.title)} (${escapeICS(session.title)})`)
        if (sub.location) {
          ics.push(`LOCATION:${escapeICS(sub.location)}`)
        }
        const catLabel = sub.category || 'general'
        ics.push(`CATEGORIES:${catLabel.toUpperCase()}`)
        ics.push(`STATUS:${sub.completed ? 'COMPLETED' : 'CONFIRMED'}`)
        ics.push('END:VEVENT')
      }
    }

    ics.push('END:VCALENDAR')

    return new Response(ics.join('\r\n'), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="calmtodo.ics"',
        // Tell Google Calendar to re-fetch frequently
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })
  } catch (err) {
    console.error('calendar-feed error:', err)
    const message = err instanceof Error ? err.message : String(err)
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

// Date math is done in UTC on purpose: the values are calendar dates / wall-clock times, and UTC
// has no DST transitions to skew them.

function compactDate(isoDate: string): string {
  return isoDate.replace(/-/g, '')
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function toLocalDateTime(isoDate: string, time: string): Date {
  const [h = '00', m = '00', s = '00'] = time.split(':')
  return new Date(`${isoDate}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:${s.padStart(2, '0')}Z`)
}

/** YYYYMMDDTHHMMSS with no timezone designator. */
function formatFloating(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').slice(0, 15)
}

function formatICSTimestamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
}

function escapeICS(str: string): string {
  if (!str) return ''
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}
