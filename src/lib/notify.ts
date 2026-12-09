import { toast } from 'sonner'

import { errorMessage } from '@/lib/utils'

export type ErrorReporter = (message: string, error: unknown) => void

/** Logs the error and shows it as a toast. */
export const notifyError: ErrorReporter = (message, error) => {
  console.error(message, error)
  toast.error(message, { description: errorMessage(error) })
}
