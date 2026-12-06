import { describe, expect, it } from 'vitest'

import { decodeFeedUrl, encodeFeedUrl, safeHref } from './links'

describe('safeHref', () => {
  it('allows http(s) URLs', () => {
    expect(safeHref('https://maps.google.com/?q=cafe')).toBe('https://maps.google.com/?q=cafe')
    expect(safeHref(' http://example.com ')).toBe('http://example.com/')
  })

  it('rejects script URLs and plain text', () => {
    expect(safeHref('javascript:alert(1)')).toBeNull()
    expect(safeHref('data:text/html,<b>x</b>')).toBeNull()
    expect(safeHref('The usual place')).toBeNull()
    expect(safeHref('')).toBeNull()
  })
})

describe('feed URL encoding', () => {
  // The original app used btoa(unescape(encodeURIComponent(str))); stored rows must stay readable.
  const legacyEncode = (s: string) => btoa(unescape(encodeURIComponent(s)))

  it('is compatible with the original encoding, including non-ASCII', () => {
    const url = 'https://calendar.example.com/feed.ics?name=Café'
    expect(encodeFeedUrl(url)).toBe(legacyEncode(url))
    expect(decodeFeedUrl(legacyEncode(url))).toBe(url)
  })

  it('passes through values that were never encoded', () => {
    expect(decodeFeedUrl('webcal://p01-caldav.icloud.com/x.ics')).toBe(
      'webcal://p01-caldav.icloud.com/x.ics',
    )
  })
})
