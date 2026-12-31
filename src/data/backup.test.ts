import { beforeEach, describe, expect, it } from 'vitest'
import { BackupError, exportBackup, getLastBackupAt, parseBackup, requestPersistence, restoreBackup } from './backup'
import { resetDb } from './db'
import { addExpense, addIncome, addLoan, addPayment, addPurpose, addSource, loadState, setInitialBalance } from './repo'

async function seed() {
  await setInitialBalance(10_000_000)
  const purpose = await addPurpose('Ăn uống')
  const source = await addSource('Lương')
  await addIncome({ date: '2026-12-01', amount: 5_000_000, sourceId: source.id, note: 'Tháng 12' })
  await addExpense({ date: '2026-12-02', total: 200_000, note: '', allocations: [{ purposeId: purpose.id, amount: 200_000 }] })
  const loan = await addLoan({ direction: 'borrow', person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-03' })
  await addPayment({ loanId: loan.id, date: '2026-12-10', amount: 1_000_000 })
}

beforeEach(async () => {
  await resetDb()
})

describe('export and restore', () => {
  it('round-trips the whole state', async () => {
    await seed()
    const before = await loadState()
    const json = await exportBackup()
    await resetDb()
    expect((await loadState()).expenses).toEqual([])
    await restoreBackup(parseBackup(json))
    expect(await loadState()).toEqual(before)
  })

  it('records the time of the last backup', async () => {
    expect(await getLastBackupAt()).toBeNull()
    await exportBackup()
    expect(await getLastBackupAt()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('keeps existing data when a restore fails midway', async () => {
    await seed()
    const before = await loadState()
    const dup = before.purposes[0]
    await expect(restoreBackup({ ...before, initialBalance: 1, purposes: [dup, dup] })).rejects.toBeDefined()
    expect(await loadState()).toEqual(before)
  })
})

describe('parseBackup', () => {
  const valid = async () => {
    await seed()
    return JSON.parse(await exportBackup())
  }
  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
  })
  it('rejects another app and another version', async () => {
    const good = await valid()
    expect(() => parseBackup(JSON.stringify({ ...good, app: 'other' }))).toThrow(BackupError)
    expect(() => parseBackup(JSON.stringify({ ...good, version: 2 }))).toThrow(BackupError)
  })
  it('rejects a payment pointing at a loan that does not exist', async () => {
    const good = await valid()
    good.data.payments[0].loanId = 'missing'
    expect(() => parseBackup(JSON.stringify(good))).toThrow(BackupError)
  })
  it('accepts an optional HH:mm time on expenses and rejects a malformed one', async () => {
    const good = await valid()
    good.data.expenses[0].time = '18:30'
    expect(parseBackup(JSON.stringify(good)).expenses[0].time).toBe('18:30')
    for (const bad of ['25:00', '9:5', 'abc', 1830]) {
      good.data.expenses[0].time = bad
      expect(() => parseBackup(JSON.stringify(good)), String(bad)).toThrow(BackupError)
    }
  })
  it('accepts the lock flag as a boolean and rejects anything else', async () => {
    const good = await valid()
    good.data.expenses[0].locked = true
    good.data.incomes[0].locked = true
    const parsed = parseBackup(JSON.stringify(good))
    expect(parsed.expenses[0].locked).toBe(true)
    expect(parsed.incomes[0].locked).toBe(true)
    good.data.expenses[0].locked = 'yes'
    expect(() => parseBackup(JSON.stringify(good))).toThrow(BackupError)
    good.data.expenses[0].locked = false
    good.data.incomes[0].locked = 1
    expect(() => parseBackup(JSON.stringify(good))).toThrow(BackupError)
  })
  it('rejects non-integer money', async () => {
    const good = await valid()
    good.data.initialBalance = 1.5
    expect(() => parseBackup(JSON.stringify(good))).toThrow(BackupError)
  })
  it('imports pre-cash backups with account-funded expenses and an empty transfer list', async () => {
    const old = await valid()
    delete old.data.initialCashBalance
    delete old.data.transfers
    for (const expense of old.data.expenses) delete expense.paidFrom
    const parsed = parseBackup(JSON.stringify(old))
    expect(parsed.initialCashBalance).toBe(0)
    expect(parsed.transfers).toEqual([])
    expect(parsed.expenses[0].paidFrom).toBeUndefined()
  })
})

describe('requestPersistence', () => {
  it('resolves false when the browser has no storage manager', async () => {
    expect(await requestPersistence()).toBe(false)
  })
})

describe('where an income was received', () => {
  it('survives a backup round trip and rejects unknown values', async () => {
    const source = await addSource('Lương')
    await addIncome({ date: '2026-12-01', amount: 5_000, sourceId: source.id, note: '', receivedIn: 'cash' })
    const file = JSON.parse(await exportBackup())
    expect(parseBackup(JSON.stringify(file)).incomes[0].receivedIn).toBe('cash')
    file.data.incomes[0].receivedIn = 'wallet'
    expect(() => parseBackup(JSON.stringify(file))).toThrow(BackupError)
  })
})
