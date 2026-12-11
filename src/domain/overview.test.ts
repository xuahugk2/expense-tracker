import { describe, expect, it } from 'vitest'
import { incomeBySource } from './overview'
import type { Income, IncomeSource } from './types'

const sources: IncomeSource[] = [
  { id: 'salary', name: 'Lương', hidden: false },
  { id: 'family', name: 'Gia đình gửi', hidden: false },
  { id: 'bonus', name: 'Thưởng', hidden: true },
]
const inc = (id: string, sourceId: string, amount: number): Income => ({ id, date: '2026-12-01', amount, sourceId, note: '' })

describe('incomeBySource', () => {
  it('groups by source, largest first, with whole-number percentages', () => {
    const rows = incomeBySource([inc('1', 'family', 3_000_000), inc('2', 'salary', 5_000_000), inc('3', 'bonus', 1_000_000)], sources)
    expect(rows).toEqual([
      { sourceId: 'salary', name: 'Lương', amount: 5_000_000, percent: 56 },
      { sourceId: 'family', name: 'Gia đình gửi', amount: 3_000_000, percent: 33 },
      { sourceId: 'bonus', name: 'Thưởng', amount: 1_000_000, percent: 11 },
    ])
  })
  it('adds several incomes of one source and skips sources with no income', () => {
    const rows = incomeBySource([inc('1', 'salary', 2_000_000), inc('2', 'salary', 3_000_000)], sources)
    expect(rows).toEqual([{ sourceId: 'salary', name: 'Lương', amount: 5_000_000, percent: 100 }])
  })
  it('is empty without income', () => {
    expect(incomeBySource([], sources)).toEqual([])
  })
})
