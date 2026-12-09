import { describe, expect, it } from 'vitest'

import {
  clampDate,
  formatDateRange,
  formatLongDate,
  formatTime,
  getMonthGrid,
  getWeekGrid,
  toDbTime,
  toIsoDate,
} from './dates'

describe('getMonthGrid', () => {
  it('starts on Monday and pads to whole weeks', () => {
    // July 2026 starts on a Wednesday and ends on a Friday.
    const grid = getMonthGrid(new Date(2026, 6, 15))
    expect(grid).toHaveLength(35)
    expect(grid[0]).toEqual({ date: '2026-06-29', dayOfMonth: 29, inCurrentMonth: false })
    expect(grid[2]).toEqual({ date: '2026-07-01', dayOfMonth: 1, inCurrentMonth: true })
    expect(grid.at(-1)).toEqual({ date: '2026-08-02', dayOfMonth: 2, inCurrentMonth: false })
  })

  it('uses six rows when the month needs them', () => {
    // August 2026 starts on a Saturday.
    expect(getMonthGrid(new Date(2026, 7, 1))).toHaveLength(42)
  })
})

describe('getWeekGrid', () => {
  it('returns Monday to Sunday of the given week', () => {
    const week = getWeekGrid(new Date(2026, 6, 19)) // a Sunday
    expect(week.map((d) => d.date)).toEqual([
      '2026-07-13',
      '2026-07-14',
      '2026-07-15',
      '2026-07-16',
      '2026-07-17',
      '2026-07-18',
      '2026-07-19',
    ])
  })
})

describe('formatting helpers', () => {
  it('formats dates in local time', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(formatLongDate('2026-07-03')).toBe('Friday, 3 July 2026')
  })

  it('formats date ranges', () => {
    expect(formatDateRange('2026-07-03', null)).toBe('2026-07-03')
    expect(formatDateRange('2026-07-03', '2026-07-03')).toBe('2026-07-03')
    expect(formatDateRange('2026-07-03', '2026-07-05')).toBe('2026-07-03 → 2026-07-05')
  })

  it('shows stored times as local wall-clock time without any timezone shift', () => {
    expect(formatTime('18:30:00')).toBe('18:30')
    expect(formatTime(null)).toBe('')
  })

  it('converts time inputs to database values', () => {
    expect(toDbTime('09:15')).toBe('09:15:00')
    expect(toDbTime('')).toBeNull()
  })

  it('clamps dates into a range', () => {
    expect(clampDate('2026-07-01', '2026-07-03', '2026-07-05')).toBe('2026-07-03')
    expect(clampDate('2026-07-09', '2026-07-03', '2026-07-05')).toBe('2026-07-05')
    expect(clampDate('2026-07-04', '2026-07-03', '2026-07-05')).toBe('2026-07-04')
  })
})
