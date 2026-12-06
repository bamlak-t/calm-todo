import * as React from 'react'
import { cn } from 'cn'

const fieldClasses =
  'w-full min-w-0 rounded-md border-[2.5px] border-input bg-card px-3 py-2 font-sans text-sm text-foreground transition-shadow outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:shadow-hard-sm disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(fieldClasses, className)} {...props} />
}

export { Input, fieldClasses }
