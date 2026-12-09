export { cn } from 'cn'

/** Client-generated primary key, so new rows never need a temp-id → UUID reconciliation step. */
export function createId(): string {
  return crypto.randomUUID()
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return String(error)
}
