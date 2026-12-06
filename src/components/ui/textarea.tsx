import * as React from 'react'
import { cn } from 'cn'

import { fieldClasses } from '@/components/ui/input'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea data-slot="textarea" className={cn(fieldClasses, 'min-h-15', className)} {...props} />
  )
}

export { Textarea }
