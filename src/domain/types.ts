export type Vnd = number
export type IsoDate = string

export interface Purpose { id: string; name: string; hidden: boolean }
export interface IncomeSource { id: string; name: string; hidden: boolean }
export interface Income { id: string; date: IsoDate; amount: Vnd; sourceId: string; note: string; receivedIn?: 'account' | 'cash'; locked?: boolean }
export interface Allocation { purposeId: string; amount: Vnd }
export interface Expense { id: string; date: IsoDate; time?: string; total: Vnd; note: string; allocations: Allocation[]; paidFrom?: 'account' | 'cash'; locked?: boolean }
export interface Transfer { id: string; direction: 'withdraw' | 'deposit'; date: IsoDate; amount: Vnd; fee: Vnd; note: string; locked?: boolean }
export interface Loan {
  id: string
  direction: 'borrow' | 'lend'
  person: string
  principal: Vnd
  repayable: Vnd
  date: IsoDate
}
export interface Payment { id: string; loanId: string; date: IsoDate; amount: Vnd }
export interface AppState {
  initialBalance: Vnd
  initialCashBalance?: Vnd
  purposes: Purpose[]
  sources: IncomeSource[]
  incomes: Income[]
  expenses: Expense[]
  loans: Loan[]
  payments: Payment[]
  transfers?: Transfer[]
}
