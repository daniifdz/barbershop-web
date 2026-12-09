import { describe, expect, it } from 'vitest'
import { formatPrice } from '../lib/money'
import { addMonths, formatHour, todayInMadrid } from '../lib/time'

describe('formatting', () => {
  it('shows every time in Europe/Madrid, in winter and in summer', () => {
    expect(formatHour('2026-12-09T09:00:00Z')).toBe('10:00')
    expect(formatHour('2027-06-09T09:00:00Z')).toBe('11:00')
    expect(formatHour('2026-12-09T10:00:00+01:00')).toBe('10:00')
    expect(formatHour('2026-12-09T09:00:00')).toBe('10:00')
  })

  it('takes "today" from Madrid, not from the browser', () => {
    expect(todayInMadrid(new Date('2026-12-08T23:30:00Z'))).toBe('2026-12-09')
  })

  it('adds months without overflowing', () => {
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28')
  })

  it('formats price strings as euros', () => {
    expect(formatPrice('10.00')).toMatch(/^10,00\s€$/)
    expect(formatPrice('13.5')).toMatch(/^13,50\s€$/)
  })
})
