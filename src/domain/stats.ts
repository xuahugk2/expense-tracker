import { addDays, isoWeekday } from './dates'
import { borrowCost } from './loans'
import type { Expense, IsoDate, Loan, Vnd } from './types'

export type PeriodKind = 'week' | 'month' | 'quarter' | 'year'
export type Range = { start: IsoDate; end: IsoDate }

const pad = (n: number) => String(n).padStart(2, '0')

function ymd(d: IsoDate): [number, number, number] {
  const [y, m, day] = d.split('-').map(Number)
  return [y, m, day]
}

function lastDayOfMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

function monthStart(y: number, m: number): IsoDate {
  return `${y}-${pad(m)}-01`
}

function monthEnd(y: number, m: number): IsoDate {
  return `${y}-${pad(m)}-${pad(lastDayOfMonth(y, m))}`
}

export function periodRange(kind: PeriodKind, anchor: IsoDate): Range {
  const [y, m] = ymd(anchor)
  switch (kind) {
    case 'week': {
      const start = addDays(anchor, -(isoWeekday(anchor) - 1))
      return { start, end: addDays(start, 6) }
    }
    case 'month':
      return { start: monthStart(y, m), end: monthEnd(y, m) }
    case 'quarter': {
      const first = Math.floor((m - 1) / 3) * 3 + 1
      return { start: monthStart(y, first), end: monthEnd(y, first + 2) }
    }
    case 'year':
      return { start: `${y}-01-01`, end: `${y}-12-31` }
  }
}

/** Start date of the period `delta` periods away from the one containing `anchor`. */
export function shiftPeriod(kind: PeriodKind, anchor: IsoDate, delta: number): IsoDate {
  const { start } = periodRange(kind, anchor)
  const [y, m] = ymd(start)
  switch (kind) {
    case 'week':
      return addDays(start, 7 * delta)
    case 'month':
    case 'quarter': {
      const total = y * 12 + (m - 1) + delta * (kind === 'month' ? 1 : 3)
      return monthStart(Math.floor(total / 12), (total % 12) + 1)
    }
    case 'year':
      return `${y + delta}-01-01`
  }
}

const inRange = (d: IsoDate, r: Range) => d >= r.start && d <= r.end

export function spendByPurpose(expenses: Expense[], r: Range): { purposeId: string; amount: Vnd }[] {
  const sums = new Map<string, Vnd>()
  for (const e of expenses) {
    if (!inRange(e.date, r)) continue
    for (const a of e.allocations) sums.set(a.purposeId, (sums.get(a.purposeId) ?? 0) + a.amount)
  }
  return [...sums.entries()]
    .map(([purposeId, amount]) => ({ purposeId, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export function borrowCostInRange(loans: Loan[], r: Range): Vnd {
  return loans.filter((l) => inRange(l.date, r)).reduce((sum, l) => sum + borrowCost(l), 0)
}
