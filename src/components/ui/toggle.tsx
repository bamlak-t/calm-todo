import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Toggle as TogglePrimitive } from 'radix-ui'

const toggleVariants = cva(
  'inline-flex items-center justify-center font-mono font-semibold whitespace-nowrap transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        /** Segmented control item (Month / Week switch). */
        segment:
          'rounded-sm border-[1.5px] border-transparent bg-transparent px-3 py-1 text-[0.8rem] text-foreground data-[state=on]:border-border data-[state=on]:bg-card data-[state=on]:shadow-hard-sm',
        /** Rounded category pill; the active colour comes from the `--pill-color` custom property. */
        pill: 'rounded-full border-[1.5px] border-border bg-card px-3 py-1 text-[0.72rem] text-foreground hover:bg-muted data-[state=on]:border-foreground data-[state=on]:bg-(--pill-color) data-[state=on]:text-badge data-[state=on]:shadow-hard-sm',
      },
    },
    defaultVariants: {
      variant: 'segment',
    },
  },
)

function Toggle({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
