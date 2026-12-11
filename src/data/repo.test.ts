import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from './db'
import {
  addExpense, addLoan, addPayment, addPurpose, deleteExpense, deleteLoan, deletePayment,
  hidePurpose, loadState, renamePurpose, setInitialBalance, updateExpense,
} from './repo'

beforeEach(async () => {
  await resetDb()
})

describe('settings and lists', () => {
  it('stores the initial balance', async () => {
    await setInitialBalance(5_000_000)
    expect((await loadState()).initialBalance).toBe(5_000_000)
  })
  it('hides a purpose instead of deleting it, and renames it', async () => {
    const p = await addPurpose('Ăn uống')
    await renamePurpose(p.id, 'Ăn uống hằng ngày')
    await hidePurpose(p.id)
    const state = await loadState()
    expect(state.purposes).toEqual([{ id: p.id, name: 'Ăn uống hằng ngày', hidden: true }])
  })
})

describe('expenses', () => {
  it('adds, updates and deletes', async () => {
    const e = await addExpense({ date: '2026-12-11', total: 1_000_000, note: 'Siêu thị', allocations: [{ purposeId: 'x', amount: 1_000_000 }] })
    await updateExpense({ ...e, note: 'Siêu thị lớn' })
    expect((await loadState()).expenses[0].note).toBe('Siêu thị lớn')
    await deleteExpense(e.id)
    expect((await loadState()).expenses).toEqual([])
  })
})

describe('loans and payments', () => {
  it('refuses to delete a loan that already has payments, then allows it once they are gone', async () => {
    const loan = await addLoan({ direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-01' })
    const pay = await addPayment({ loanId: loan.id, date: '2026-12-05', amount: 500_000 })
    expect(await deleteLoan(loan.id)).toBe('Khoản này đã có lần trả. Xóa các lần trả trước.')
    expect((await loadState()).loans).toHaveLength(1)
    await deletePayment(pay.id)
    expect(await deleteLoan(loan.id)).toBeNull()
    expect((await loadState()).loans).toEqual([])
  })
})
