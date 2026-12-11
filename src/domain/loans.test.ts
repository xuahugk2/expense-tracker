import { describe, expect, it } from 'vitest'
import { borrowCost, iOwe, isSettled, outstanding, owedToMe, splitLoans, validateLoan, validatePayment } from './loans'
import type { Loan, Payment } from './types'

const lendA: Loan = { id: 'A', direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-01' }
const momo: Loan = { id: 'M', direction: 'borrow', person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-02' }
const pay = (id: string, loanId: string, amount: number): Payment => ({ id, loanId, date: '2026-12-10', amount })

describe('outstanding and settlement', () => {
  it('shrinks with each payment and settles at exactly zero', () => {
    expect(outstanding(lendA, [pay('1', 'A', 500_000)])).toBe(1_500_000)
    const full = [pay('1', 'A', 500_000), pay('2', 'A', 1_500_000)]
    expect(isSettled(lendA, full)).toBe(true)
    expect(isSettled(lendA, [pay('1', 'A', 500_000)])).toBe(false)
    expect(splitLoans([lendA, momo], full)).toEqual({ active: [momo], settled: [lendA] })
  })
  it('starts a borrowed loan at the repayable amount', () => {
    expect(outstanding(momo, [])).toBe(3_300_000)
  })
})

describe('borrowCost', () => {
  it('is repayable minus principal for borrowed loans and zero for lent ones', () => {
    expect(borrowCost(momo)).toBe(300_000)
    expect(borrowCost(lendA)).toBe(0)
  })
})

describe('validatePayment', () => {
  const partial = [pay('1', 'A', 500_000)]
  it('rejects more than is owed and non-positive amounts', () => {
    expect(validatePayment(lendA, partial, 2_000_000)).toBe('Chỉ còn nợ 1.500.000₫.')
    expect(validatePayment(lendA, partial, 0)).toBe('Nhập số tiền lớn hơn 0.')
    expect(validatePayment(lendA, partial, 1_500_000)).toBeNull()
  })
  it('excludes the payment being edited from what is already paid', () => {
    const two = [pay('P1', 'A', 500_000), pay('P2', 'A', 1_000_000)]
    expect(validatePayment(lendA, two, 1_000_000, 'P1')).toBeNull()
    expect(validatePayment(lendA, two, 1_600_000, 'P1')).toBe('Chỉ còn nợ 1.000.000₫.')
  })
})

describe('validateLoan', () => {
  it('requires repayable to be at least the principal', () => {
    expect(validateLoan(3_000_000, 2_000_000)).toBe('Số tiền phải trả không được nhỏ hơn số tiền vay.')
    expect(validateLoan(3_000_000, 3_300_000)).toBeNull()
  })
})

describe('totals ignore settled loans', () => {
  it('sums what others owe me and what I owe', () => {
    const payments = [pay('1', 'A', 500_000), pay('2', 'M', 300_000)]
    expect(owedToMe([lendA, momo], payments)).toBe(1_500_000)
    expect(iOwe([lendA, momo], payments)).toBe(3_000_000)
    const settledA = [pay('1', 'A', 2_000_000)]
    expect(owedToMe([lendA], settledA)).toBe(0)
  })
})
