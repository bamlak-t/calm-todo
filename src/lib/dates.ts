import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'

import type { IsoDate } from '@/types'

const WEEK_OPTIONS = { weekStartsOn: 1 } as const

export const WEEKDAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const

export interface CalendarDay {
  date: IsoDate
  dayOfMonth: number
  inCurrentMonth: boolean
}

export function toIsoDate(date: Date): IsoDate {
  return format(date, 'yyyy-MM-dd')
}

/** Parses an ISO date as local midnight (avoids the UTC shift of `new Date('yyyy-MM-dd')`). */
export function parseIsoDate(date: IsoDate): Date {
  return parseISO(date)
}

export function todayIso(): IsoDate {
  return toIsoDate(new Date())
}

/** Monday-first month grid padded with the neighbouring months' days to whole weeks. */
export function getMonthGrid(viewDate: Date): CalendarDay[] {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(viewDate), WEEK_OPTIONS),
    end: endOfWeek(endOfMonth(viewDate), WEEK_OPTIONS),
  })
  return days.map((day) => ({
    date: toIsoDate(day),
    dayOfMonth: day.getDate(),
    inCurrentMonth: isSameMonth(day, viewDate),
  }))
}

/** The Monday-to-Sunday week containing `viewDate`. */
export function getWeekGrid(viewDate: Date): CalendarDay[] {
  const monday = startOfWeek(viewDate, WEEK_OPTIONS)
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i)
    return { date: toIsoDate(day), dayOfMonth: day.getDate(), inCurrentMonth: true }
  })
}

export function formatMonthLabel(date: Date): string {
  return format(date, 'MMMM yyyy')
}

export function formatLongDate(date: IsoDate): string {
  return format(parseIsoDate(date), 'EEEE, d MMMM yyyy')
}

export function formatDateRange(start: IsoDate, end: IsoDate | null): string {
  return end && end !== start ? `${start} → ${end}` : start
}

/** `HH:mm:ss` / `HH:mm` → `HH:mm`; empty string when there is no time. */
export function formatTime(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : ''
}

/** Value from an `<input type="time">` → database `TIME` value, or `null` when blank. */
export function toDbTime(value: string): string | null {
  return value ? `${value.slice(0, 5)}:00` : null
}

export function clampDate(date: IsoDate, min: IsoDate, max: IsoDate): IsoDate {
  if (date < min) return min
  if (date > max) return max
  return date
}
