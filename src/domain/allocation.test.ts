import { describe, expect, it } from 'vitest'
import { autoFillSingle, unallocated, validateAddAllocation, validateSave } from './allocation'

const TOTAL = 1_000_000

describe('unallocated', () => {
  it('equals the total before any split and shrinks as purposes are added', () => {
    expect(unallocated(TOTAL, [])).toBe(1_000_000)
    expect(unallocated(TOTAL, [{ purposeId: 'a', amount: 200_000 }, { purposeId: 'b', amount: 300_000 }])).toBe(500_000)
  })
})

describe('validateAddAllocation', () => {
  const existing = [{ purposeId: 'a', amount: 200_000 }, { purposeId: 'b', amount: 300_000 }]
  it('rejects an amount above what is left', () => {
    expect(validateAddAllocation(TOTAL, existing, { purposeId: 'c', amount: 600_000 })).toBe('Chỉ còn 500.000₫ chưa phân loại.')
  })
  it('rejects a purpose already in the expense', () => {
    expect(validateAddAllocation(TOTAL, existing, { purposeId: 'a', amount: 100_000 })).toBe('Mục đích này đã có trong khoản chi.')
  })
  it('accepts a valid candidate', () => {
    expect(validateAddAllocation(TOTAL, existing, { purposeId: 'c', amount: 500_000 })).toBeNull()
  })
})

describe('validateSave', () => {
  it('blocks saving while money is left unallocated', () => {
    expect(validateSave(TOTAL, [{ purposeId: 'a', amount: 500_000 }])).toBe('Còn 500.000₫ chưa phân loại. Chia hết trước khi lưu.')
    expect(validateSave(TOTAL, [])).toBe('Còn 1.000.000₫ chưa phân loại. Chia hết trước khi lưu.')
  })
  it('allows saving once fully split', () => {
    expect(validateSave(TOTAL, [{ purposeId: 'a', amount: 400_000 }, { purposeId: 'b', amount: 600_000 }])).toBeNull()
  })
  it('blocks saving when the total was lowered below the split', () => {
    expect(validateSave(400_000, [{ purposeId: 'a', amount: 500_000 }])).toBe('Đã chia vượt tổng 100.000₫. Giảm bớt các mục đích.')
  })
})

describe('autoFillSingle', () => {
  it('puts the whole total on the single chosen purpose', () => {
    expect(autoFillSingle(TOTAL, 'p1')).toEqual([{ purposeId: 'p1', amount: 1_000_000 }])
  })
})
