import { Plus, Settings } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { remoteRepository } from '@/data/remote'
import { cn } from '@/lib/utils'
import { useTodoStore } from '@/store/todo-store'
import { useUiStore } from '@/store/ui-store'

export function Header() {
  const connected = useTodoStore((s) => s.connected)
  const openDialog = useUiStore((s) => s.openDialog)

  const status = connected
    ? 'Synced with Supabase'
    : remoteRepository
      ? 'Offline: showing cached data'
      : 'Local-only mode'

  return (
    <header className="sticky top-0 z-30 border-b-[2.5px] bg-card px-6 py-3 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] max-md:px-4 max-md:py-2.5">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3">
        <h1
          title={status}
          className={cn(
            'rounded-md border-[2.5px] bg-accent-yellow px-3 py-1 text-xl font-extrabold tracking-[-0.5px] text-badge shadow-hard-sm transition-opacity duration-300',
            !connected && 'opacity-40 shadow-none',
          )}
        >
          CALM TODO
          <span className="sr-only"> ({status})</span>
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="accent"
            title="Create New..."
            aria-label="Create new"
            onClick={() => openDialog('item', { mode: 'create' })}
          >
            <Plus strokeWidth={3} />
          </Button>
          <Button
            size="icon"
            title="Settings"
            aria-label="Settings"
            onClick={() => openDialog('settings', true)}
          >
            <Settings className="size-[18px]" />
          </Button>
        </div>
      </div>
    </header>
  )
}
