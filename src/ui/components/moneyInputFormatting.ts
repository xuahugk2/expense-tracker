export function digitsOnly(value: string): string {
  const digits = value.replace(/\D/g, '')
  return digits.replace(/^0+(?=\d)/, '')
}

export function formatMoneyDigits(value: string): string {
  return digitsOnly(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function digitsBeforeCaret(value: string, position: number): number {
  return digitsOnly(value.slice(0, position)).length
}

export function caretAfterDigits(value: string, count: number): number {
  if (count <= 0) return 0
  let seen = 0
  for (let i = 0; i < value.length; i += 1) {
    if (/\d/.test(value[i])) seen += 1
    if (seen === count) return i + 1
  }
  return value.length
}

export function removeDigitBesideSeparator(
  value: string,
  position: number,
  key: 'Backspace' | 'Delete',
): { digits: string; caretDigits: number } | null {
  const digits = digitsOnly(value)
  const digitCount = digitsBeforeCaret(value, position)
  const removeAt = key === 'Backspace' && value[position - 1] === ','
    ? digitCount - 1
    : key === 'Delete' && value[position] === ','
      ? digitCount
      : -1
  if (removeAt < 0 || removeAt >= digits.length) return null

  const next = digits.slice(0, removeAt) + digits.slice(removeAt + 1)
  return { digits: next, caretDigits: key === 'Backspace' ? Math.max(0, digitCount - 1) : digitCount }
}
