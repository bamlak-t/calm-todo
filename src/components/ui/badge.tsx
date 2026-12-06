import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Slot } from 'radix-ui'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1 rounded-sm border-[1.5px] border-border px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-card text-foreground',
        yellow: 'bg-accent-yellow text-badge',
        blue: 'bg-accent-blue text-badge',
        green: 'bg-accent-green text-badge',
        purple: 'bg-accent-purple text-badge',
        orange: 'bg-accent-orange text-badge',
        rose: 'bg-accent-rose text-badge',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span'

  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
