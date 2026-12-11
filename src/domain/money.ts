import type { Vnd } from './types'

export function formatVnd(n: Vnd): string {
  const sign = n < 0 ? '-' : ''
  const digits = String(Math.abs(Math.trunc(n)))
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`
}

const GROUPED = /^\d{1,3}([.,]\d{3})+$/
const PLAIN = /^\d+$/

export function parseVnd(input: string): Vnd | null {
  const cleaned = input.trim().replace(/[₫đ]$/i, '').trim()
  if (!GROUPED.test(cleaned) && !PLAIN.test(cleaned)) return null
  const n = Number(cleaned.replace(/[.,]/g, ''))
  if (!Number.isSafeInteger(n) || n <= 0) return null
  return n
}
