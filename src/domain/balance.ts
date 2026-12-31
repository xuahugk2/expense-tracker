import type { AppState, Expense, Income, Transfer, Vnd } from './types'

export function totalIncome(incomes: Income[]): Vnd {
  return incomes.reduce((sum, i) => sum + i.amount, 0)
}

export function totalExpense(expenses: Expense[]): Vnd {
  return expenses.reduce((sum, e) => sum + e.total, 0)
}

export function computeBalance(s: AppState): Vnd {
  let balance = s.initialBalance + totalIncome(s.incomes.filter((i) => (i.receivedIn ?? 'account') === 'account'))
    - s.expenses.filter((e) => e.locked === true && (e.paidFrom ?? 'account') === 'account').reduce((sum, e) => sum + e.total, 0)
  for (const t of s.transfers ?? []) {
    balance += t.direction === 'deposit' ? t.amount : -(t.amount + t.fee)
  }
  const direction = new Map(s.loans.map((l) => [l.id, l.direction]))
  for (const loan of s.loans) {
    balance += loan.direction === 'borrow' ? loan.principal : -loan.principal
  }
  for (const p of s.payments) {
    const d = direction.get(p.loanId)
    if (d === 'lend') balance += p.amount
    else if (d === 'borrow') balance -= p.amount
  }
  return balance
}

export function computeCashBalance(s: AppState): Vnd {
  let balance = (s.initialCashBalance ?? 0)
    + totalIncome(s.incomes.filter((i) => i.receivedIn === 'cash'))
    - s.expenses.filter((e) => e.locked === true && e.paidFrom === 'cash').reduce((sum, e) => sum + e.total, 0)
  for (const t of s.transfers ?? []) balance += t.direction === 'withdraw' ? t.amount : -t.amount
  return balance
}

export function totalTransferFees(transfers: Transfer[]): Vnd {
  return transfers.filter((t) => t.direction === 'withdraw').reduce((sum, t) => sum + t.fee, 0)
}
