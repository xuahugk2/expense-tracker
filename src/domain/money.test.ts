import { describe, expect, it } from 'vitest'
import { formatVnd, parseVnd } from './money'

describe('formatVnd', () => {
  it('groups thousands with dots and appends the dong sign', () => {
    expect(formatVnd(1000000)).toBe('1.000.000₫')
    expect(formatVnd(0)).toBe('0₫')
  })
})

describe('parseVnd', () => {
  it('accepts well-formed amounts', () => {
    expect(parseVnd('1.000.000')).toBe(1000000)
    expect(parseVnd('1,000,000')).toBe(1000000)
    expect(parseVnd('1.000.000₫')).toBe(1000000)
    expect(parseVnd(' 500000 ')).toBe(500000)
  })
  it('rejects malformed, non-positive and unsafe amounts', () => {
    for (const bad of ['', 'abc', '0', '-5', '1.5', '12,5', '9007199254740993']) {
      expect(parseVnd(bad), bad).toBeNull()
    }
  })
})
