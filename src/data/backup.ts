import { db } from './db'
import { loadState } from './repo'
import type { AppState } from '../domain/types'

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

const APP_ID = 'expense-tracker'
const VERSION = 1
const bad = () => new BackupError('File sao lưu có dữ liệu không hợp lệ.')

export async function exportBackup(): Promise<string> {
  const data = await loadState()
  const exportedAt = new Date().toISOString()
  const json = JSON.stringify({ app: APP_ID, version: VERSION, exportedAt, data }, null, 2)
  await db.meta.put({ key: 'lastBackupAt', value: exportedAt })
  return json
}

export async function getLastBackupAt(): Promise<string | null> {
  const row = await db.meta.get('lastBackupAt')
  return typeof row?.value === 'string' ? row.value : null
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isMoney = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0
const isDate = (v: unknown): v is string => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isFlag = (v: unknown): boolean => v === undefined || typeof v === 'boolean'
const isTime = (v: unknown): v is string => isStr(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

function list<T>(v: unknown, check: (o: Obj) => boolean): T[] {
  if (!Array.isArray(v)) throw bad()
  for (const item of v) if (!isObj(item) || !check(item)) throw bad()
  return v as T[]
}

export function parseBackup(json: string): AppState {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw new BackupError('File sao lưu không đọc được.')
  }
  if (!isObj(raw) || raw.app !== APP_ID) throw new BackupError('File này không phải bản sao lưu của app.')
  if (raw.version !== VERSION) throw new BackupError('Phiên bản sao lưu không được hỗ trợ.')
  const d = raw.data
  if (!isObj(d) || !Number.isSafeInteger(d.initialBalance) ||
      (d.initialCashBalance !== undefined && !isMoney(d.initialCashBalance))) throw bad()

  const named = (o: Obj) => isStr(o.id) && isStr(o.name) && typeof o.hidden === 'boolean'
  const purposes = list<AppState['purposes'][number]>(d.purposes, named)
  const sources = list<AppState['sources'][number]>(d.sources, named)
  const incomes = list<AppState['incomes'][number]>(d.incomes, (o) =>
    isStr(o.id) && isDate(o.date) && isMoney(o.amount) && isStr(o.sourceId) && isStr(o.note) && isFlag(o.locked) &&
    (o.receivedIn === undefined || o.receivedIn === 'account' || o.receivedIn === 'cash'))
  const expenses = list<AppState['expenses'][number]>(d.expenses, (o) =>
    isStr(o.id) && isDate(o.date) && (o.time === undefined || isTime(o.time)) && isMoney(o.total) && isStr(o.note) && isFlag(o.locked) && Array.isArray(o.allocations) &&
    (o.paidFrom === undefined || o.paidFrom === 'account' || o.paidFrom === 'cash') &&
    o.allocations.every((a) => isObj(a) && isStr(a.purposeId) && isMoney(a.amount)))
  const loans = list<AppState['loans'][number]>(d.loans, (o) =>
    isStr(o.id) && (o.direction === 'borrow' || o.direction === 'lend') && isStr(o.person) &&
    isMoney(o.principal) && isMoney(o.repayable) && isDate(o.date))
  const payments = list<AppState['payments'][number]>(d.payments, (o) =>
    isStr(o.id) && isStr(o.loanId) && isDate(o.date) && isMoney(o.amount))
  const transfers = d.transfers === undefined ? [] : list<NonNullable<AppState['transfers']>[number]>(d.transfers, (o) =>
    isStr(o.id) && (o.direction === 'withdraw' || o.direction === 'deposit') && isDate(o.date) &&
    isMoney(o.amount) && isMoney(o.fee) && isStr(o.note) && isFlag(o.locked))

  const loanIds = new Set(loans.map((l) => l.id))
  const purposeIds = new Set(purposes.map((p) => p.id))
  const sourceIds = new Set(sources.map((s) => s.id))
  if (payments.some((p) => !loanIds.has(p.loanId))) throw bad()
  if (incomes.some((i) => !sourceIds.has(i.sourceId))) throw bad()
  if (expenses.some((e) => e.allocations.some((a) => !purposeIds.has(a.purposeId)))) throw bad()

  return {
    initialBalance: d.initialBalance as number,
    initialCashBalance: typeof d.initialCashBalance === 'number' ? d.initialCashBalance : 0,
    purposes, sources, incomes, expenses, loans, payments, transfers,
  }
}

/** Replaces everything in one transaction: if any write fails, nothing changes. */
export async function restoreBackup(s: AppState): Promise<void> {
  const lists = [db.purposes, db.sources, db.incomes, db.expenses, db.loans, db.payments, db.transfers]
  await db.transaction('rw', [...lists, db.meta], async () => {
    await Promise.all(lists.map((t) => t.clear()))
    await db.purposes.bulkAdd(s.purposes)
    await db.sources.bulkAdd(s.sources)
    await db.incomes.bulkAdd(s.incomes)
    await db.expenses.bulkAdd(s.expenses)
    await db.loans.bulkAdd(s.loans)
    await db.payments.bulkAdd(s.payments)
    await db.transfers.bulkAdd(s.transfers ?? [])
    await db.meta.put({ key: 'initialBalance', value: s.initialBalance })
    await db.meta.put({ key: 'initialCashBalance', value: s.initialCashBalance ?? 0 })
  })
}

export async function requestPersistence(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
