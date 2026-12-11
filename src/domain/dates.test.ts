import { describe, expect, it } from 'vitest'
import { addDays, isoWeekday, toIsoDate } from './dates'

describe('dates', () => {
  it('numbers weekdays with Monday = 1 and Sunday = 7', () => {
    expect(isoWeekday('2026-12-07')).toBe(1)
    expect(isoWeekday('2026-12-13')).toBe(7)
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('formats a local Date as YYYY-MM-DD', () => {
    expect(toIsoDate(new Date(2026, 11, 11))).toBe('2026-12-11')
  })
})
