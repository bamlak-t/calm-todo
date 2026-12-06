import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatMonthLabel, WEEKDAY_LABELS } from '@/lib/dates'
import { useUiStore, type CalendarView } from '@/store/ui-store'

import { CalendarGrid } from './calendar-grid'

export function CalendarSection() {
  const viewDate = useUiStore((s) => s.viewDate)
  const view = useUiStore((s) => s.view)
  const navigate = useUiStore((s) => s.navigate)
  const goToToday = useUiStore((s) => s.goToToday)
  const setView = useUiStore((s) => s.setView)

  return (
    <section
      aria-label="Calendar"
      className="mb-6 rounded-lg border-[2.5px] bg-card p-5 shadow-hard-md max-md:p-4"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl tracking-[-0.5px]" aria-live="polite">
          {formatMonthLabel(viewDate)}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => navigate(-1)}>
            Prev
          </Button>
          <Button size="sm" variant="primary" onClick={goToToday}>
            Today
          </Button>
          <Button size="sm" onClick={() => navigate(1)}>
            Next
          </Button>

          <ToggleGroup
            type="single"
            variant="segment"
            aria-label="Calendar view"
            value={view}
            onValueChange={(value) => value && setView(value as CalendarView)}
            className="gap-1 rounded-md border-[2.5px] bg-background p-1"
          >
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
            <ToggleGroupItem value="week">Week</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {/* On narrow screens the grid keeps a usable width and scrolls horizontally. */}
      <div className="max-md:-mx-2.5 max-md:overflow-x-auto max-md:px-2.5 max-md:pb-2">
        <div className="max-md:min-w-[600px]">
          <div
            aria-hidden
            className="mb-2 grid grid-cols-7 gap-1.5 text-center font-mono text-[0.85rem] font-bold text-muted-foreground max-md:gap-1 max-md:text-xs"
          >
            {WEEKDAY_LABELS.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>
          <CalendarGrid />
        </div>
      </div>
    </section>
  )
}
