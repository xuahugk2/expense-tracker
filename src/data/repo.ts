import { db } from './db'
import { computeBalance, computeCashBalance } from '../domain/balance'
import type { AppState, Expense, Income, IncomeSource, Loan, Payment, Purpose, Transfer, Vnd } from '../domain/types'

const newId = () => crypto.randomUUID()
const STATE_TABLES = [db.purposes, db.sources, db.incomes, db.expenses, db.loans, db.payments, db.transfers, db.meta]

export async function loadState(): Promise<AppState> {
  const [purposes, sources, incomes, expenses, loans, payments, transfers, initial, initialCash] = await Promise.all([
    db.purposes.toArray(), db.sources.toArray(), db.incomes.toArray(),
    db.expenses.toArray(), db.loans.toArray(), db.payments.toArray(), db.transfers.toArray(),
    db.meta.get('initialBalance'), db.meta.get('initialCashBalance'),
  ])
  return {
    initialBalance: typeof initial?.value === 'number' ? initial.value : 0,
    initialCashBalance: typeof initialCash?.value === 'number' ? initialCash.value : 0,
    purposes, sources, incomes, expenses, loans, payments, transfers,
  }
}

export async function setInitialBalance(n: Vnd): Promise<void> {
  await db.meta.put({ key: 'initialBalance', value: n })
}

export async function setInitialCashBalance(n: Vnd): Promise<void> {
  await db.meta.put({ key: 'initialCashBalance', value: n })
}

export async function addPurpose(name: string): Promise<Purpose> {
  const p: Purpose = { id: newId(), name, hidden: false }
  await db.purposes.add(p)
  return p
}
export async function renamePurpose(id: string, name: string): Promise<void> {
  await db.purposes.update(id, { name })
}
export async function hidePurpose(id: string): Promise<void> {
  await db.purposes.update(id, { hidden: true })
}

export async function addSource(name: string): Promise<IncomeSource> {
  const s: IncomeSource = { id: newId(), name, hidden: false }
  await db.sources.add(s)
  return s
}
export async function renameSource(id: string, name: string): Promise<void> {
  await db.sources.update(id, { name })
}
export async function hideSource(id: string): Promise<void> {
  await db.sources.update(id, { hidden: true })
}

const EDIT_LOCKED = 'Khoản này đã chốt, không thể sửa.'
const DELETE_LOCKED = 'Khoản này đã chốt, không thể xóa.'
const MISSING = 'Không tìm thấy khoản này.'
const CASH_INSUFFICIENT = 'Số tiền vượt quá Tiền mặt hiện có.'
const ACCOUNT_INSUFFICIENT = 'Số tiền rút và phí vượt quá Tiền đang có.'
const NEGATIVE_BALANCE = 'Thay đổi này làm số dư tiền mặt hoặc tài khoản bị âm.'

function assertBalances(state: AppState, message: string): void {
  if (computeBalance(state) < 0 || computeCashBalance(state) < 0) throw new Error(message)
}

export async function addIncome(i: Omit<Income, 'id'>): Promise<Income> {
  const row = { ...i, id: newId(), locked: i.locked ?? false }
  await db.incomes.add(row)
  return row
}
export async function updateIncome(i: Income): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.incomes.get(i.id)
    if (!current) return MISSING
    if (current.locked) return EDIT_LOCKED
    try {
      const state = await loadState()
      assertBalances({ ...state, incomes: state.incomes.map((row) => row.id === i.id ? { ...i, locked: false } : row) }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.incomes.put({ ...i, locked: false })
    return null
  })
}
export async function deleteIncome(id: string): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.incomes.get(id)
    if (!current) return MISSING
    if (current.locked) return DELETE_LOCKED
    try {
      const state = await loadState()
      assertBalances({ ...state, incomes: state.incomes.filter((row) => row.id !== id) }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.incomes.delete(id)
    return null
  })
}
export async function lockIncome(id: string): Promise<string | null> {
  return db.transaction('rw', db.incomes, async () => {
    if (!(await db.incomes.get(id))) return MISSING
    await db.incomes.update(id, { locked: true })
    return null
  })
}

export async function addExpense(e: Omit<Expense, 'id'>): Promise<Expense> {
  const row: Expense = { ...e, id: newId(), locked: e.locked ?? false }
  await db.transaction('rw', STATE_TABLES, async () => {
    if (row.locked && row.paidFrom === 'cash') {
      const state = await loadState()
      if (computeCashBalance({ ...state, expenses: [...state.expenses, row] }) < 0) throw new Error(CASH_INSUFFICIENT)
    }
    await db.expenses.add(row)
  })
  return row
}
export async function updateExpense(e: Expense): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.expenses.get(e.id)
    if (!current) return MISSING
    if (current.locked) return EDIT_LOCKED
    try {
      const state = await loadState()
      assertBalances({ ...state, expenses: state.expenses.map((row) => row.id === e.id ? { ...e, locked: false } : row) }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.expenses.put({ ...e, locked: false })
    return null
  })
}
export async function deleteExpense(id: string): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.expenses.get(id)
    if (!current) return MISSING
    if (current.locked) return DELETE_LOCKED
    try {
      const state = await loadState()
      assertBalances({ ...state, expenses: state.expenses.filter((row) => row.id !== id) }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.expenses.delete(id)
    return null
  })
}
export async function lockExpense(id: string): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.expenses.get(id)
    if (!current) return MISSING
    if (current.paidFrom === 'cash') {
      const state = await loadState()
      const expenses = state.expenses.map((row) => row.id === id ? { ...row, locked: true } : row)
      if (computeCashBalance({ ...state, expenses }) < 0) return CASH_INSUFFICIENT
    }
    await db.expenses.update(id, { locked: true })
    return null
  })
}

export async function addTransfer(t: Omit<Transfer, 'id'>): Promise<Transfer> {
  if (!Number.isSafeInteger(t.amount) || t.amount <= 0) throw new Error('Số tiền chuyển phải lớn hơn 0.')
  if (!Number.isSafeInteger(t.fee) || t.fee < 0) throw new Error('Phí rút không được âm.')
  const row: Transfer = { ...t, id: newId(), fee: t.direction === 'withdraw' ? t.fee : 0, locked: t.locked ?? false }
  await db.transaction('rw', STATE_TABLES, async () => {
    const state = await loadState()
    const next = { ...state, transfers: [...(state.transfers ?? []), row] }
    if (row.direction === 'withdraw' && computeBalance(next) < 0) throw new Error(ACCOUNT_INSUFFICIENT)
    if (row.direction === 'deposit' && computeCashBalance(next) < 0) throw new Error(CASH_INSUFFICIENT)
    await db.transfers.add(row)
  })
  return row
}

export async function updateTransfer(t: Transfer): Promise<string | null> {
  if (!Number.isSafeInteger(t.amount) || t.amount <= 0) return 'Số tiền chuyển phải lớn hơn 0.'
  if (!Number.isSafeInteger(t.fee) || t.fee < 0) return 'Phí rút không được âm.'
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.transfers.get(t.id)
    if (!current) return MISSING
    if (current.locked) return EDIT_LOCKED
    try {
      const state = await loadState()
      const transfers = (state.transfers ?? []).map((row) => row.id === t.id ? { ...t, locked: false, fee: t.direction === 'withdraw' ? t.fee : 0 } : row)
      assertBalances({ ...state, transfers }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.transfers.put({ ...t, locked: false, fee: t.direction === 'withdraw' ? t.fee : 0 })
    return null
  })
}

export async function deleteTransfer(id: string): Promise<string | null> {
  return db.transaction('rw', STATE_TABLES, async () => {
    const current = await db.transfers.get(id)
    if (!current) return MISSING
    if (current.locked) return DELETE_LOCKED
    try {
      const state = await loadState()
      assertBalances({ ...state, transfers: (state.transfers ?? []).filter((row) => row.id !== id) }, NEGATIVE_BALANCE)
    } catch (error) {
      return error instanceof Error ? error.message : NEGATIVE_BALANCE
    }
    await db.transfers.delete(id)
    return null
  })
}

export async function lockTransfer(id: string): Promise<string | null> {
  return db.transaction('rw', db.transfers, async () => {
    if (!(await db.transfers.get(id))) return MISSING
    await db.transfers.update(id, { locked: true })
    return null
  })
}

export async function addLoan(l: Omit<Loan, 'id'>): Promise<Loan> {
  const row = { ...l, id: newId() }
  await db.loans.add(row)
  return row
}
export async function deleteLoan(id: string): Promise<string | null> {
  if ((await db.payments.where('loanId').equals(id).count()) > 0) {
    return 'Khoản này đã có lần trả. Xóa các lần trả trước.'
  }
  await db.loans.delete(id)
  return null
}

export async function addPayment(p: Omit<Payment, 'id'>): Promise<Payment> {
  const row = { ...p, id: newId() }
  await db.payments.add(row)
  return row
}
export async function updatePayment(p: Payment): Promise<void> {
  await db.payments.put(p)
}
export async function deletePayment(id: string): Promise<void> {
  await db.payments.delete(id)
}
