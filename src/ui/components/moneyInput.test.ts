import { describe, expect, it } from 'vitest'
import {
  caretAfterDigits, digitsBeforeCaret, digitsOnly, formatMoneyDigits, removeDigitBesideSeparator,
} from './moneyInputFormatting'

describe('money input formatting helpers', () => {
  it('normalizes grouped paste, leading zeroes, empty input, and non-digits', () => {
    expect(digitsOnly('1.500.000')).toBe('1500000')
    expect(digitsOnly('1,500,000')).toBe('1500000')
    expect(digitsOnly('000a012')).toBe('12')
    expect(digitsOnly('000')).toBe('0')
    expect(digitsOnly('')).toBe('')
    expect(formatMoneyDigits('1500000')).toBe('1,500,000')
    expect(formatMoneyDigits('0')).toBe('0')
  })

  it('maps a digit offset to its formatted caret position', () => {
    const formatted = formatMoneyDigits('12394567')
    expect(formatted).toBe('12,394,567')
    expect(digitsBeforeCaret('1,2394,567', 5)).toBe(4)
    expect(caretAfterDigits(formatted, 4)).toBe(5)
  })

  it('removes the neighboring digit for Backspace and Delete beside a comma', () => {
    expect(removeDigitBesideSeparator('12,345', 3, 'Backspace')).toEqual({ digits: '1345', caretDigits: 1 })
    expect(removeDigitBesideSeparator('12,345', 2, 'Delete')).toEqual({ digits: '1245', caretDigits: 2 })
    expect(removeDigitBesideSeparator('12,345', 4, 'Backspace')).toBeNull()
  })
})
