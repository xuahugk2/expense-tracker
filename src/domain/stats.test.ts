import { describe, expect, it } from 'vitest'
import { borrowCostInRange, periodRange, purposeHistory, shiftPeriod, spendByPurpose } from './stats'
import type { Expense, Loan } from './types'

describe('periodRange', () => {
  it('weeks run Monday to Sunday', () => {
    expect(periodRange('week', '2026-12-13')).toEqual({ start: '2026-12-07', end: '2026-12-13' })
    expect(periodRange('week', '2026-12-14')).toEqual({ start: '2026-12-14', end: '2026-12-20' })
  })
  it('quarters follow the calendar at the boundary', () => {
    expect(periodRange('quarter', '2026-03-31')).toEqual({ start: '2026-01-01', end: '2026-03-31' })
    expect(periodRange('quarter', '2026-04-01')).toEqual({ start: '2026-04-01', end: '2026-06-30' })
  })
  it('months handle leap years and years span January to December', () => {
    expect(periodRange('month', '2028-02-10')).toEqual({ start: '2028-02-01', end: '2028-02-29' })
    expect(periodRange('year', '2026-12-31')).toEqual({ start: '2026-01-01', end: '2026-12-31' })
  })
})

describe('shiftPeriod', () => {
  it('moves by whole periods and lands inside the target period', () => {
    expect(periodRange('month', shiftPeriod('month', '2026-01-31', -1)).start).toBe('2025-12-01')
    expect(periodRange('week', shiftPeriod('week', '2026-12-13', 1)).start).toBe('2026-12-14')
    expect(periodRange('quarter', shiftPeriod('quarter', '2026-02-10', 1)).start).toBe('2026-04-01')
    expect(periodRange('year', shiftPeriod('year', '2026-06-01', -1)).start).toBe('2025-01-01')
  })
})

const exp = (id: string, date: string, total: number, allocations: Expense['allocations']): Expense => ({
  id, date, total, note: '', allocations,
})

describe('spendByPurpose', () => {
  const range = { start: '2026-12-07', end: '2026-12-13' }
  it('adds the split parts per purpose, largest first, ignoring other periods', () => {
    const rows = spendByPurpose(
      [
        exp('1', '2026-12-08', 1_000_000, [{ purposeId: 'food', amount: 200_000 }, { purposeId: 'personal', amount: 300_000 }, { purposeId: 'home', amount: 500_000 }]),
        exp('2', '2026-12-13', 100_000, [{ purposeId: 'food', amount: 100_000 }]),
        exp('3', '2026-12-14', 999_000, [{ purposeId: 'food', amount: 999_000 }]),
      ],
      range,
    )
    expect(rows).toEqual([
      { purposeId: 'home', amount: 500_000 },
      { purposeId: 'food', amount: 300_000 },
      { purposeId: 'personal', amount: 300_000 },
    ])
  })
})

describe('borrowCostInRange', () => {
  const loans: Loan[] = [
    { id: 'M', direction: 'borrow', person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-08' },
    { id: 'A', direction: 'lend', person: 'A', principal: 1_000_000, repayable: 1_200_000, date: '2026-12-08' },
    { id: 'Z', direction: 'borrow', person: 'Old', principal: 1_000_000, repayable: 1_100_000, date: '2026-11-30' },
  ]
  it('counts by loan date, only for borrowed loans', () => {
    expect(borrowCostInRange(loans, { start: '2026-12-01', end: '2026-12-31' })).toBe(300_000)
    expect(borrowCostInRange(loans, { start: '2026-11-01', end: '2026-11-30' })).toBe(100_000)
  })
})

describe('day period', () => {
  it('is a single day and shifts by whole days', () => {
    expect(periodRange('day', '2026-12-11')).toEqual({ start: '2026-12-11', end: '2026-12-11' })
    expect(shiftPeriod('day', '2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftPeriod('day', '2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('purposeHistory', () => {
  const e = (id: string, date: string, time: string | undefined, note: string, allocations: Expense['allocations']): Expense => ({
    id, date, time, note, total: allocations.reduce((s, a) => s + a.amount, 0), allocations,
  })
  const range = { start: '2026-12-01', end: '2026-12-31' }

  it('lists each spend on one purpose using that purpose’s share, newest first', () => {
    const rows = purposeHistory(
      [
        e('1', '2026-12-08', '18:30', 'Siêu thị', [{ purposeId: 'food', amount: 200_000 }, { purposeId: 'home', amount: 500_000 }]),
        e('2', '2026-12-20', undefined, '', [{ purposeId: 'food', amount: 100_000 }]),
        e('3', '2026-11-30', '09:00', 'Tháng trước', [{ purposeId: 'food', amount: 999_000 }]),
        e('4', '2026-12-09', '10:00', '', [{ purposeId: 'home', amount: 50_000 }]),
      ],
      'food',
      range,
    )
    expect(rows).toEqual([
      { expenseId: '2', date: '2026-12-20', time: undefined, amount: 100_000, note: '' },
      { expenseId: '1', date: '2026-12-08', time: '18:30', amount: 200_000, note: 'Siêu thị' },
    ])
  })

  it('orders the same day by time, entries without a time last', () => {
    const rows = purposeHistory(
      [
        e('a', '2026-12-08', '09:00', '', [{ purposeId: 'food', amount: 1 }]),
        e('b', '2026-12-08', undefined, '', [{ purposeId: 'food', amount: 2 }]),
        e('c', '2026-12-08', '18:30', '', [{ purposeId: 'food', amount: 3 }]),
      ],
      'food',
      range,
    )
    expect(rows.map((r) => r.expenseId)).toEqual(['c', 'a', 'b'])
  })
})
