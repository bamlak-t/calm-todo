import { MapPin } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { CATEGORIES } from '@/lib/constants'
import { safeHref } from '@/lib/links'
import { cn } from '@/lib/utils'
import type { CategoryKey } from '@/types'

/** Category badge; collapses to its initial on small screens. */
export function CategoryBadge({
  category,
  className,
}: {
  category: CategoryKey
  className?: string
}) {
  const { name, color } = CATEGORIES[category]
  return (
    <Badge
      className={cn(
        'min-w-[110px] justify-center text-badge max-md:min-w-0 max-md:px-1.5',
        className,
      )}
      style={{ background: color }}
    >
      <span className="max-md:hidden">{name}</span>
      <span className="md:hidden" aria-hidden>
        {name.charAt(0)}
      </span>
    </Badge>
  )
}

/** Location as a "Map" link for URLs, or plain text otherwise. Non-http(s) values never become links. */
export function LocationLink({ location }: { location: string }) {
  const href = safeHref(location)
  const classes =
    'inline-flex max-w-40 shrink-0 items-center gap-1 truncate rounded-sm border border-muted-foreground bg-background px-1.5 py-0.5 font-mono text-[0.65rem] font-bold text-muted-foreground max-md:max-w-[70px]'

  if (!href) {
    return (
      <span className={classes} title={location}>
        <MapPin className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{location}</span>
      </span>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={location}
      onClick={(e) => e.stopPropagation()}
      className={cn(classes, 'no-underline hover:text-foreground')}
    >
      <MapPin className="size-3 shrink-0" aria-hidden />
      Map
    </a>
  )
}
