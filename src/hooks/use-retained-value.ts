import { useState } from 'react'

/**
 * Returns the last non-null value. Lets a dialog keep rendering its content while the close
 * animation plays after its payload has been cleared.
 */
export function useRetainedValue<T>(value: T | null): T | null {
  const [retained, setRetained] = useState(value)
  if (value !== null && value !== retained) setRetained(value)
  return value ?? retained
}
