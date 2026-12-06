import type { CSSProperties } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/constants'
import type { CategoryKey } from '@/types'

interface CategoryPillsProps {
  value: CategoryKey
  onChange: (value: CategoryKey) => void
  className?: string
}

export function CategoryPills({ value, onChange, className }: CategoryPillsProps) {
  return (
    <ToggleGroup
      type="single"
      variant="pill"
      aria-label="Category"
      value={value}
      // Radix emits '' when the active pill is clicked again; a category is always required.
      onValueChange={(next) => next && onChange(next as CategoryKey)}
      className={className}
    >
      {CATEGORY_KEYS.map((key) => (
        <ToggleGroupItem
          key={key}
          value={key}
          style={{ '--pill-color': CATEGORIES[key].color } as CSSProperties}
        >
          {CATEGORIES[key].name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
