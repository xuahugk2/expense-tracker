import type { AppState, Expense, Income, Vnd } from './types'

export function totalIncome(incomes: Income[]): Vnd {
  return incomes.reduce((sum, i) => sum + i.amount, 0)
}

export function totalExpense(expenses: Expense[]): Vnd {
  return expenses.reduce((sum, e) => sum + e.total, 0)
}

export function computeBalance(s: AppState): Vnd {
  let balance = s.initialBalance + totalIncome(s.incomes) - totalExpense(s.expenses)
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
