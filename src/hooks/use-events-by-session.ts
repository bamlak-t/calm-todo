import { useMemo } from 'react'

import { groupEventsBySession } from '@/lib/sessions'
import { useTodoStore } from '@/store/todo-store'

/** Events grouped per session in chronological order, recomputed only when events change. */
export function useEventsBySession() {
  const events = useTodoStore((s) => s.events)
  return useMemo(() => groupEventsBySession(events), [events])
}
