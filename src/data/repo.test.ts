import { beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from './db'
import { computeBalance, computeCashBalance } from '../domain/balance'
import {
  addExpense, addIncome, addLoan, addPayment, addPurpose, addSource, deleteExpense, deleteIncome, deleteLoan,
  deletePayment, hidePurpose, loadState, lockExpense, lockIncome, renamePurpose, setInitialBalance,
  updateExpense, updateIncome, addTransfer, deleteTransfer, lockTransfer, setInitialCashBalance, updateTransfer,
} from './repo'

beforeEach(async () => {
  await resetDb()
})

describe('settings and lists', () => {
  it('stores the initial balance', async () => {
    await setInitialBalance(5_000_000)
    expect((await loadState()).initialBalance).toBe(5_000_000)
  })
  it('stores a separate initial cash balance', async () => {
    await setInitialCashBalance(700_000)
    expect((await loadState()).initialCashBalance).toBe(700_000)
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
    await setInitialBalance(2_000_000)
    const e = await addExpense({ date: '2026-12-11', total: 1_000_000, note: 'Siêu thị', allocations: [{ purposeId: 'x', amount: 1_000_000 }] })
    await updateExpense({ ...e, note: 'Siêu thị lớn' })
    expect((await loadState()).expenses[0].note).toBe('Siêu thị lớn')
    await deleteExpense(e.id)
    expect((await loadState()).expenses).toEqual([])
  })

  it('does not deduct pending cash expenses and enforces the limit when they are finalized', async () => {
    await setInitialCashBalance(100)
    const pending = await addExpense({ date: '2026-12-11', total: 101, note: '', allocations: [], paidFrom: 'cash' })
    expect((await loadState()).expenses).toHaveLength(1)
    expect(await lockExpense(pending.id)).toBe('Số tiền vượt quá Tiền mặt hiện có.')
    expect((await loadState()).expenses[0].locked).toBe(false)

    const exact = await addExpense({ date: '2026-12-11', total: 100, note: '', allocations: [], paidFrom: 'cash', locked: true })
    expect(exact.locked).toBe(true)
    expect((await loadState()).expenses).toHaveLength(2)
  })

  it('refuses an income edit or deletion that makes the account negative', async () => {
    const source = await addSource('Lương')
    const income = await addIncome({ date: '2026-12-01', amount: 100, sourceId: source.id, note: '' })
    await addExpense({ date: '2026-12-02', total: 100, note: '', allocations: [], locked: true })
    expect(await updateIncome({ ...income, amount: 99 })).toContain('bị âm')
    expect(await deleteIncome(income.id)).toContain('bị âm')
    expect((await loadState()).incomes[0].amount).toBe(100)
  })

  it('prevents edits and deletion that would leave either balance negative', async () => {
    await setInitialBalance(100)
    await setInitialCashBalance(0)
    const out = await addTransfer({ direction: 'withdraw', date: '2026-12-01', amount: 100, fee: 0, note: '' })
    const cashExpense = await addExpense({ date: '2026-12-02', total: 100, note: '', allocations: [], paidFrom: 'cash', locked: true })
    expect(await updateTransfer({ ...out, amount: 101 })).toContain('số dư')
    expect(await deleteTransfer(out.id)).toContain('số dư')
    expect((await loadState()).transfers?.[0].amount).toBe(100)
    expect((await loadState()).expenses[0].id).toBe(cashExpense.id)
  })
})

describe('transfers', () => {
  it('allows exact withdrawal plus fee, limits deposits to cash, and locks permanently', async () => {
    await setInitialBalance(101)
    await setInitialCashBalance(100)
    const withdrawal = await addTransfer({ direction: 'withdraw', date: '2026-12-01', amount: 100, fee: 1, note: '' })
    await expect(addTransfer({ direction: 'deposit', date: '2026-12-02', amount: 201, fee: 0, note: '' }))
      .rejects.toThrow('Số tiền vượt quá Tiền mặt hiện có.')
    expect(await updateTransfer({ ...withdrawal, fee: 2 })).toContain('số dư')
    expect(await lockTransfer(withdrawal.id)).toBeNull()
    expect(await updateTransfer({ ...withdrawal, note: 'đổi' })).toBe('Khoản này đã chốt, không thể sửa.')
    expect(await deleteTransfer(withdrawal.id)).toBe('Khoản này đã chốt, không thể xóa.')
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
    await setInitialBalance(200_000)
    const e = await addExpense(expense)
    expect(await lockExpense(e.id)).toBeNull()
    expect(await updateExpense({ ...e, note: 'đổi', locked: false })).toBe('Khoản này đã chốt, không thể sửa.')
    expect(await deleteExpense(e.id)).toBe('Khoản này đã chốt, không thể xóa.')
    const [row] = (await loadState()).expenses
    expect(row.note).toBe('Cà phê')
    expect(row.locked).toBe(true)
  })

  it('deducts a pending expense from the selected balance only after locking it', async () => {
    await setInitialBalance(500_000)
    await setInitialCashBalance(300_000)
    const accountExpense = await addExpense({ ...expense, total: 100_000 })
    const cashExpense = await addExpense({ ...expense, total: 50_000, paidFrom: 'cash' })
    expect(computeBalance(await loadState())).toBe(500_000)
    expect(computeCashBalance(await loadState())).toBe(300_000)

    expect(await lockExpense(accountExpense.id)).toBeNull()
    expect(await lockExpense(cashExpense.id)).toBeNull()
    expect(computeBalance(await loadState())).toBe(400_000)
    expect(computeCashBalance(await loadState())).toBe(250_000)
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
    await setInitialBalance(200_000)
    const e = await addExpense(expense)
    expect(await updateExpense({ ...e, note: 'x', locked: true })).toBeNull()
    const [row] = (await loadState()).expenses
    expect(row.note).toBe('x')
    expect(row.locked).toBe(false)
  })

  it('edits and deletes open rows, and treats rows saved before locks existed as open', async () => {
    await setInitialBalance(100_000)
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
