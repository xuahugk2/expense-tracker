import { describe, expect, it } from 'vitest'
import { computeBalance, totalExpense, totalIncome } from './balance'
import type { AppState } from './types'

const empty = (over: Partial<AppState> = {}): AppState => ({
  initialBalance: 0, purposes: [], sources: [], incomes: [], expenses: [], loans: [], payments: [], ...over,
})

describe('computeBalance', () => {
  it('starts at the initial balance', () => {
    expect(computeBalance(empty({ initialBalance: 10_000_000 }))).toBe(10_000_000)
  })

  it('lending then spending then being repaid', () => {
    const base = empty({
      initialBalance: 10_000_000,
      loans: [{ id: 'L1', direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-01' }],
      expenses: [{ id: 'E1', date: '2026-12-02', total: 1_000_000, note: '', allocations: [{ purposeId: 'p', amount: 1_000_000 }] }],
    })
    expect(computeBalance(base)).toBe(7_000_000)
    const repaid = { ...base, payments: [{ id: 'P1', loanId: 'L1', date: '2026-12-05', amount: 2_000_000 }] }
    expect(computeBalance(repaid)).toBe(9_000_000)
  })

  it('borrowing more than received costs the difference once fully repaid', () => {
    const loan = { id: 'L2', direction: 'borrow' as const, person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-01' }
    expect(computeBalance(empty({ loans: [loan] }))).toBe(3_000_000)
    const paid = empty({
      loans: [loan],
      payments: [
        { id: 'P1', loanId: 'L2', date: '2026-12-10', amount: 1_000_000 },
        { id: 'P2', loanId: 'L2', date: '2026-12-20', amount: 2_300_000 },
      ],
    })
    expect(computeBalance(paid)).toBe(-300_000)
  })

  it('income adds exactly its amount', () => {
    const s = empty({ incomes: [{ id: 'I1', date: '2026-12-01', amount: 500_000, sourceId: 's', note: '' }] })
    expect(computeBalance(s)).toBe(500_000)
  })
})

describe('totals', () => {
  it('sums incomes and expenses', () => {
    expect(totalIncome([
      { id: '1', date: '2026-12-01', amount: 5_000_000, sourceId: 'a', note: '' },
      { id: '2', date: '2026-12-02', amount: 1_000_000, sourceId: 'b', note: '' },
    ])).toBe(6_000_000)
    expect(totalExpense([{ id: '1', date: '2026-12-01', total: 400_000, note: '', allocations: [] }])).toBe(400_000)
  })
})
