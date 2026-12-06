// Supabase Edge Function: ical-proxy
// Fetches a public iCal (.ics / webcal://) feed server-side (avoiding browser CORS limits) and
// returns its events as JSON: [{ summary, date: 'YYYY-MM-DD' }, ...].
//
// Deploy with:
//   supabase functions deploy ical-proxy --no-verify-jwt --project-ref ipiuhnopkycycirspeky

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey',
}

const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' }

interface ParsedEvent {
  summary: string
  date: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const param = new URL(req.url).searchParams.get('url')
    if (!param) {
      return new Response(JSON.stringify({ error: "Missing 'url' parameter" }), {
        status: 400,
        headers: jsonHeaders,
      })
    }

    const target = resolveFeedUrl(param)
    if (!target) {
      return new Response(
        JSON.stringify({ error: 'Only http(s) and webcal feed URLs are supported' }),
        {
          status: 400,
          headers: jsonHeaders,
        },
      )
    }

    const res = await fetch(target)
    if (!res.ok) {
      throw new Error(`Failed to fetch calendar: ${res.status} ${res.statusText}`)
    }

    return new Response(JSON.stringify(parseIcs(await res.text())), { headers: jsonHeaders })
  } catch (err) {
    console.error('ical-proxy error:', err)
    const message = err instanceof Error ? err.message : String(err)
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: jsonHeaders })
  }
})

/**
 * Accepts a plain URL or the base64 form the app stores, rewrites webcal:// to https:// (fetch
 * can't use the webcal scheme) and refuses anything that isn't http(s).
 */
function resolveFeedUrl(value: string): URL | null {
  let raw = value.trim()
  if (!/^(https?|webcal):/i.test(raw)) {
    try {
      raw = new TextDecoder().decode(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)))
    } catch {
      return null
    }
  }
  raw = raw.replace(/^webcal:/i, 'https:')
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

function parseIcs(ics: string): ParsedEvent[] {
  // Unfold continuation lines (RFC 5545 §3.1) before parsing.
  const lines = ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)
  const results: ParsedEvent[] = []
  let current: { summary?: string; start?: string } | null = null

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {}
    } else if (line === 'END:VEVENT') {
      if (current?.start) {
        results.push({ summary: current.summary || 'Busy', date: current.start })
      }
      current = null
    } else if (current) {
      // Property names may carry parameters, e.g. "SUMMARY;LANGUAGE=en:" or "DTSTART;TZID=...:".
      const colon = line.indexOf(':')
      if (colon === -1) continue
      const name = line.slice(0, colon).split(';')[0].toUpperCase()
      const value = line.slice(colon + 1)

      if (name === 'SUMMARY') {
        current.summary = unescapeText(value)
      } else if (name === 'DTSTART') {
        const date = value.trim()
        if (/^\d{8}/.test(date)) {
          current.start = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
        }
      }
    }
  }

  return results
}

function unescapeText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, ch) => (ch === 'n' || ch === 'N' ? '\n' : ch))
}
