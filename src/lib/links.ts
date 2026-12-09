/** Returns the value as a link target only when it is an absolute http(s) URL. */
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

/**
 * Calendar feed URLs are stored base64-encoded (UTF-8) in Supabase, matching the original app.
 * This is light obfuscation, not encryption.
 */
export function encodeFeedUrl(url: string): string {
  const bytes = new TextEncoder().encode(url)
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
}

export function decodeFeedUrl(value: string): string {
  try {
    const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Plain (un-encoded) URLs contain characters outside the base64 alphabet.
    return value
  }
}
