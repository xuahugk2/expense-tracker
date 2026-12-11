import { formatVnd } from './money'
import type { Loan, Payment, Vnd } from './types'

function paidFor(loan: Loan, payments: Payment[], excludeId?: string): Vnd {
  return payments
    .filter((p) => p.loanId === loan.id && p.id !== excludeId)
    .reduce((sum, p) => sum + p.amount, 0)
}

export function outstanding(loan: Loan, payments: Payment[]): Vnd {
  return loan.repayable - paidFor(loan, payments)
}

export function isSettled(loan: Loan, payments: Payment[]): boolean {
  return outstanding(loan, payments) === 0
}

export function validateLoan(principal: Vnd, repayable: Vnd): string | null {
  if (repayable < principal) return 'Số tiền phải trả không được nhỏ hơn số tiền vay.'
  return null
}

export function validatePayment(
  loan: Loan,
  payments: Payment[],
  amount: Vnd,
  editingPaymentId?: string,
): string | null {
  if (!(amount > 0)) return 'Nhập số tiền lớn hơn 0.'
  const left = loan.repayable - paidFor(loan, payments, editingPaymentId)
  if (amount > left) return `Chỉ còn nợ ${formatVnd(left)}.`
  return null
}

export function splitLoans(loans: Loan[], payments: Payment[]): { active: Loan[]; settled: Loan[] } {
  const active: Loan[] = []
  const settled: Loan[] = []
  for (const l of loans) (isSettled(l, payments) ? settled : active).push(l)
  return { active, settled }
}

function sumOutstanding(loans: Loan[], payments: Payment[], direction: Loan['direction']): Vnd {
  return loans
    .filter((l) => l.direction === direction)
    .reduce((sum, l) => sum + outstanding(l, payments), 0)
}

export function owedToMe(loans: Loan[], payments: Payment[]): Vnd {
  return sumOutstanding(loans, payments, 'lend')
}

export function iOwe(loans: Loan[], payments: Payment[]): Vnd {
  return sumOutstanding(loans, payments, 'borrow')
}

export function borrowCost(loan: Loan): Vnd {
  return loan.direction === 'borrow' ? loan.repayable - loan.principal : 0
}
