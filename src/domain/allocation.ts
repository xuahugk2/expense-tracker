import { formatVnd } from './money'
import type { Allocation, Vnd } from './types'

export function unallocated(total: Vnd, a: Allocation[]): Vnd {
  return total - a.reduce((sum, x) => sum + x.amount, 0)
}

export function validateAddAllocation(total: Vnd, a: Allocation[], candidate: Allocation): string | null {
  if (a.some((x) => x.purposeId === candidate.purposeId)) return 'Mục đích này đã có trong khoản chi.'
  const left = unallocated(total, a)
  if (candidate.amount > left) return `Chỉ còn ${formatVnd(left)} chưa phân loại.`
  return null
}

export function validateSave(total: Vnd, a: Allocation[]): string | null {
  const left = unallocated(total, a)
  if (left > 0) return `Còn ${formatVnd(left)} chưa phân loại. Chia hết trước khi lưu.`
  if (left < 0) return `Đã chia vượt tổng ${formatVnd(-left)}. Giảm bớt các mục đích.`
  return null
}

export function autoFillSingle(total: Vnd, purposeId: string): Allocation[] {
  return [{ purposeId, amount: total }]
}
