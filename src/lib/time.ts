import { TIME_ZONE } from '../config'

/** Calendar days are plain "YYYY-MM-DD" strings; instants are parsed with their offset. */
export type Day = string

export function parseInstant(iso: string): Date {
  // The API sends UTC with "Z". A value without an offset is read as UTC, never as local time.
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`)
}

const dayInZone = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
const hourInZone = new Intl.DateTimeFormat('es-ES', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const longDayInZone = new Intl.DateTimeFormat('es-ES', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' })
const longDay = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
const monthYear = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', month: 'long', year: 'numeric' })

export const formatHour = (iso: string) => hourInZone.format(parseInstant(iso))
export const formatInstantDay = (iso: string) => longDayInZone.format(parseInstant(iso))
export const todayInMadrid = (now = new Date()): Day => dayInZone.format(now)

const toUtc = (day: Day) => new Date(`${day}T12:00:00Z`)
const fromUtc = (date: Date): Day => date.toISOString().slice(0, 10)

export const formatDay = (day: Day) => longDay.format(toUtc(day))
export const formatMonth = (day: Day) => monthYear.format(toUtc(day))

export function addDays(day: Day, amount: number): Day {
  const date = toUtc(day)
  date.setUTCDate(date.getUTCDate() + amount)
  return fromUtc(date)
}

/** Same day of the month, clamped to the month's length (31 Jan + 1 month = 28 Feb). */
export function addMonths(day: Day, amount: number): Day {
  const date = toUtc(day)
  const wanted = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + amount)
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(wanted, last))
  return fromUtc(date)
}

/** Monday = 0 ... Sunday = 6. */
export const weekday = (day: Day) => (toUtc(day).getUTCDay() + 6) % 7

export const isDay = (value: string | null): value is Day =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value).getTime()) && fromUtc(toUtc(value)) === value
