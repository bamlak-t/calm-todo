import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FieldProps {
  label: string
  htmlFor?: string
  className?: string
  children: ReactNode
}

/** Label + control stack used throughout the dialog forms. */
export function Field({ label, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn('mb-3', className)}>
      {htmlFor ? (
        <Label htmlFor={htmlFor}>{label}</Label>
      ) : (
        <span className="mb-1 block font-mono text-[0.8rem] font-bold">{label}</span>
      )}
      {children}
    </div>
  )
}

/** Side-by-side fields that stack on small screens. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="flex gap-3 *:flex-1 max-md:flex-col max-md:gap-0">{children}</div>
}

export function FormActions({
  submitLabel,
  disabled,
}: {
  submitLabel: string
  disabled?: boolean
}) {
  return (
    <DialogFooter>
      <DialogClose asChild>
        <Button>Cancel</Button>
      </DialogClose>
      <Button type="submit" variant="primary" disabled={disabled}>
        {submitLabel}
      </Button>
    </DialogFooter>
  )
}

export function MissingItem({ onDone }: { onDone: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Not found</DialogTitle>
        <DialogDescription>This item no longer exists. It may have been deleted.</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="primary" onClick={onDone}>
          Close
        </Button>
      </DialogFooter>
    </>
  )
}
