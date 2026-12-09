import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useEventsBySession } from '@/hooks/use-events-by-session'
import { SESSIONS_PER_PAGE } from '@/lib/constants'
import { countPending, filterSessions, isInbox } from '@/lib/sessions'
import { cn } from '@/lib/utils'
import { useTodoStore } from '@/store/todo-store'

import { SessionCard } from './session-card'

/** Fixed bottom accordion holding the ranked session list. */
export function TodoDrawer() {
  const sessions = useTodoStore((s) => s.sessions)
  const reorderSession = useTodoStore((s) => s.reorderSession)
  const eventsBySession = useEventsBySession()

  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [showCompleted, setShowCompleted] = useState(false)
  const [page, setPage] = useState(1)

  const filtered = useMemo(
    () => filterSessions(sessions, eventsBySession, { query, showCompleted }),
    [sessions, eventsBySession, query, showCompleted],
  )
  const pending = useMemo(
    () => countPending(sessions, eventsBySession),
    [sessions, eventsBySession],
  )

  // Reordering works against the whole filtered list, so it also crosses page boundaries.
  const orderable = filtered.filter((s) => !isInbox(s)).map((s) => s.id)
  const totalPages = Math.max(1, Math.ceil(filtered.length / SESSIONS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (currentPage - 1) * SESSIONS_PER_PAGE,
    currentPage * SESSIONS_PER_PAGE,
  )

  const updateFilter = (apply: () => void) => {
    apply()
    setPage(1)
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40">
      <div className="pointer-events-auto mx-auto max-w-[1400px] px-4 max-md:px-0">
        <section
          aria-label="Todo sessions"
          className="overflow-hidden rounded-t-lg border-[2.5px] border-b-0 bg-card shadow-[0_-4px_20px_rgba(0,0,0,0.15)] max-md:rounded-none max-md:border-x-0"
        >
          <div
            className={cn(
              'flex flex-col gap-2 border-b-2 border-transparent bg-card px-5 py-3.5 max-md:px-3.5 max-md:py-2.5',
              expanded && 'border-border bg-background',
            )}
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="todo-drawer-body"
              onClick={() => setExpanded((v) => !v)}
              className="flex w-full items-center justify-between rounded-sm text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-3">
                <h3 className="text-[1.1rem]">Todo</h3>
                <Badge variant="yellow">{pending} Pending</Badge>
              </span>
              <span className="text-muted-foreground">
                {expanded ? <ChevronDown className="size-5" /> : <ChevronUp className="size-5" />}
                <span className="sr-only">{expanded ? 'Collapse' : 'Expand'} todo list</span>
              </span>
            </button>

            {expanded && (
              <div className="flex items-center justify-between gap-3">
                <Input
                  type="search"
                  aria-label="Search sessions"
                  placeholder="Search sessions..."
                  value={query}
                  onChange={(e) => updateFilter(() => setQuery(e.target.value))}
                  className="flex-1 px-2.5 py-1.5 text-[0.8rem]"
                />
                <label
                  htmlFor="show-completed"
                  className="flex cursor-pointer items-center gap-2 font-mono text-xs font-semibold whitespace-nowrap text-muted-foreground select-none"
                >
                  <Switch
                    id="show-completed"
                    checked={showCompleted}
                    onCheckedChange={(checked) => updateFilter(() => setShowCompleted(checked))}
                  />
                  Show completed
                </label>
              </div>
            )}
          </div>

          <div
            id="todo-drawer-body"
            inert={!expanded}
            className={cn(
              'overflow-y-auto px-5 transition-[max-height,padding] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]',
              expanded ? 'max-h-[60vh] py-5 max-md:max-h-[70vh] max-md:p-3' : 'max-h-0',
            )}
          >
            {pageItems.length === 0 ? (
              <p className="p-6 text-center font-mono text-muted-foreground">
                {query
                  ? 'No sessions match your search.'
                  : 'No todo sessions yet. Click + to add one!'}
              </p>
            ) : (
              <div className="flex flex-col gap-3 pb-3">
                {pageItems.map((session) => {
                  const position = orderable.indexOf(session.id)
                  return (
                    <SessionCard
                      key={session.id}
                      session={session}
                      events={eventsBySession.get(session.id) ?? []}
                      canMoveUp={position > 0}
                      canMoveDown={position !== -1 && position < orderable.length - 1}
                      onMove={(direction) => void reorderSession(session.id, direction, orderable)}
                    />
                  )
                })}
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-3">
              <Button
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Prev
              </Button>
              <span className="font-mono text-[0.8rem]">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
