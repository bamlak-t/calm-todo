import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Slot } from 'radix-ui'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border-[2.5px] border-border font-mono font-semibold whitespace-nowrap shadow-hard-sm transition-all duration-150 outline-none select-none hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-card text-foreground',
        primary: 'bg-primary text-primary-foreground',
        accent: 'bg-accent-yellow text-badge',
        destructive: 'border-destructive bg-card text-destructive',
        ghost:
          'border-transparent bg-transparent text-muted-foreground shadow-none hover:translate-0 hover:text-foreground hover:shadow-none active:translate-0',
      },
      size: {
        default: 'px-3.5 py-2 text-sm max-md:px-2.5 max-md:py-1.5 max-md:text-[0.8rem]',
        sm: "px-2 py-1 text-xs max-md:px-2.5 max-md:py-1.5 max-md:text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        xs: "px-1.5 py-0.5 text-[0.7rem] [&_svg:not([class*='size-'])]:size-3",
        icon: 'px-2.5 py-1.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
