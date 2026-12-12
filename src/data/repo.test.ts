import { beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from './db'
import {
  addExpense, addIncome, addLoan, addPayment, addPurpose, addSource, deleteExpense, deleteIncome, deleteLoan,
  deletePayment, hidePurpose, loadState, lockExpense, lockIncome, renamePurpose, setInitialBalance,
  updateExpense, updateIncome,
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

describe('locking', () => {
  const expense = { date: '2026-12-11', total: 100_000, note: 'Cà phê', allocations: [{ purposeId: 'x', amount: 100_000 }] }
  const income = (sourceId: string) => ({ date: '2026-12-01', amount: 5_000_000, sourceId, note: 'Lương' })

  it('creates new entries open', async () => {
    const src = await addSource('Lương')
    await addExpense(expense)
    await addIncome(income(src.id))
    const state = await loadState()
    expect(state.expenses[0].locked).toBe(false)
    expect(state.incomes[0].locked).toBe(false)
  })

  it('refuses to edit or delete a locked expense, and keeps it unchanged', async () => {
    const e = await addExpense(expense)
    expect(await lockExpense(e.id)).toBeNull()
    expect(await updateExpense({ ...e, note: 'đổi', locked: false })).toBe('Khoản này đã chốt, không thể sửa.')
    expect(await deleteExpense(e.id)).toBe('Khoản này đã chốt, không thể xóa.')
    const [row] = (await loadState()).expenses
    expect(row.note).toBe('Cà phê')
    expect(row.locked).toBe(true)
  })

  it('refuses to edit or delete a locked income', async () => {
    const src = await addSource('Lương')
    const i = await addIncome(income(src.id))
    expect(await lockIncome(i.id)).toBeNull()
    expect(await updateIncome({ ...i, amount: 1 })).toBe('Khoản này đã chốt, không thể sửa.')
    expect(await deleteIncome(i.id)).toBe('Khoản này đã chốt, không thể xóa.')
    expect((await loadState()).incomes[0].amount).toBe(5_000_000)
  })

  it('does not let an update lock or unlock a row', async () => {
    const e = await addExpense(expense)
    expect(await updateExpense({ ...e, note: 'x', locked: true })).toBeNull()
    const [row] = (await loadState()).expenses
    expect(row.note).toBe('x')
    expect(row.locked).toBe(false)
  })

  it('edits and deletes open rows, and treats rows saved before locks existed as open', async () => {
    await db.expenses.add({ id: 'old', date: '2026-11-01', total: 10_000, note: '', allocations: [] })
    expect(await updateExpense({ id: 'old', date: '2026-11-01', total: 20_000, note: '', allocations: [] })).toBeNull()
    expect((await loadState()).expenses[0].total).toBe(20_000)
    expect(await deleteExpense('old')).toBeNull()
    expect((await loadState()).expenses).toEqual([])

    const src = await addSource('Lương')
    const i = await addIncome(income(src.id))
    expect(await updateIncome({ ...i, amount: 6_000_000 })).toBeNull()
    expect((await loadState()).incomes[0].amount).toBe(6_000_000)
    expect(await deleteIncome(i.id)).toBeNull()
    expect((await loadState()).incomes).toEqual([])
  })
})
