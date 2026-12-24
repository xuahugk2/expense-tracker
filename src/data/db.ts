import Dexie, { type Table } from 'dexie'
import type { Expense, Income, IncomeSource, Loan, Payment, Purpose, Transfer } from '../domain/types'

export interface MetaRow { key: string; value: unknown }

export class AppDb extends Dexie {
  purposes!: Table<Purpose, string>
  sources!: Table<IncomeSource, string>
  incomes!: Table<Income, string>
  expenses!: Table<Expense, string>
  loans!: Table<Loan, string>
  payments!: Table<Payment, string>
  transfers!: Table<Transfer, string>
  meta!: Table<MetaRow, string>

  constructor() {
    super('expense-tracker')
    this.version(1).stores({
      purposes: 'id',
      sources: 'id',
      incomes: 'id',
      expenses: 'id',
      loans: 'id',
      payments: 'id, loanId',
      meta: 'key',
    })
    this.version(2).stores({
      purposes: 'id',
      sources: 'id',
      incomes: 'id',
      expenses: 'id',
      loans: 'id',
      payments: 'id, loanId',
      transfers: 'id, direction, date',
      meta: 'key',
    })
  }
}

export const db = new AppDb()

/** Wipes every table. Used by tests and never reachable from the UI. */
export async function resetDb(): Promise<void> {
  await db.delete()
  await db.open()
}
