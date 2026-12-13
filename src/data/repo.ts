import { db } from './db'
import type { AppState, Expense, Income, IncomeSource, Loan, Payment, Purpose, Vnd } from '../domain/types'

const newId = () => crypto.randomUUID()

export async function loadState(): Promise<AppState> {
  const [purposes, sources, incomes, expenses, loans, payments, initial] = await Promise.all([
    db.purposes.toArray(), db.sources.toArray(), db.incomes.toArray(),
    db.expenses.toArray(), db.loans.toArray(), db.payments.toArray(),
    db.meta.get('initialBalance'),
  ])
  return {
    initialBalance: typeof initial?.value === 'number' ? initial.value : 0,
    purposes, sources, incomes, expenses, loans, payments,
  }
}

export async function setInitialBalance(n: Vnd): Promise<void> {
  await db.meta.put({ key: 'initialBalance', value: n })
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

export async function addIncome(i: Omit<Income, 'id'>): Promise<Income> {
  const row = { ...i, id: newId(), locked: i.locked ?? false }
  await db.incomes.add(row)
  return row
}
export async function updateIncome(i: Income): Promise<string | null> {
  return db.transaction('rw', db.incomes, async () => {
    const current = await db.incomes.get(i.id)
    if (!current) return MISSING
    if (current.locked) return EDIT_LOCKED
    await db.incomes.put({ ...i, locked: false })
    return null
  })
}
export async function deleteIncome(id: string): Promise<string | null> {
  return db.transaction('rw', db.incomes, async () => {
    const current = await db.incomes.get(id)
    if (!current) return MISSING
    if (current.locked) return DELETE_LOCKED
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
  const row = { ...e, id: newId(), locked: e.locked ?? false }
  await db.expenses.add(row)
  return row
}
export async function updateExpense(e: Expense): Promise<string | null> {
  return db.transaction('rw', db.expenses, async () => {
    const current = await db.expenses.get(e.id)
    if (!current) return MISSING
    if (current.locked) return EDIT_LOCKED
    await db.expenses.put({ ...e, locked: false })
    return null
  })
}
export async function deleteExpense(id: string): Promise<string | null> {
  return db.transaction('rw', db.expenses, async () => {
    const current = await db.expenses.get(id)
    if (!current) return MISSING
    if (current.locked) return DELETE_LOCKED
    await db.expenses.delete(id)
    return null
  })
}
export async function lockExpense(id: string): Promise<string | null> {
  return db.transaction('rw', db.expenses, async () => {
    if (!(await db.expenses.get(id))) return MISSING
    await db.expenses.update(id, { locked: true })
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
