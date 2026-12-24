import { useId, useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import {
  caretAfterDigits, digitsBeforeCaret, digitsOnly, formatMoneyDigits, removeDigitBesideSeparator,
} from './moneyInputFormatting'

export default function MoneyInput(props: {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
}) {
  const id = useId()
  const errId = `${id}-error`
  const inputRef = useRef<HTMLInputElement>(null)
  const pendingCaret = useRef<{ start: number; end: number } | null>(null)
  const displayValue = formatMoneyDigits(props.value)

  useLayoutEffect(() => {
    const caret = pendingCaret.current
    const input = inputRef.current
    if (caret && input) {
      input.setSelectionRange(caret.start, caret.end)
      pendingCaret.current = null
    }
  }, [props.value])

  const handleChange = (input: HTMLInputElement) => {
    const typed = input.value
    const digits = digitsOnly(typed)
    const formatted = formatMoneyDigits(digits)
    const start = caretAfterDigits(formatted, Math.min(
      digitsBeforeCaret(typed, input.selectionStart ?? typed.length),
      digits.length,
    ))
    const end = caretAfterDigits(formatted, Math.min(
      digitsBeforeCaret(typed, input.selectionEnd ?? typed.length),
      digits.length,
    ))
    pendingCaret.current = digits === digitsOnly(props.value) ? null : { start, end }
    input.value = formatted
    input.setSelectionRange(start, end)
    props.onChange(digits)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? start
    if (start !== end || (event.key !== 'Backspace' && event.key !== 'Delete')) return

    const removal = removeDigitBesideSeparator(input.value, start, event.key)
    if (!removal) return

    event.preventDefault()
    const formatted = formatMoneyDigits(removal.digits)
    const caret = caretAfterDigits(formatted, Math.min(removal.caretDigits, removal.digits.length))
    pendingCaret.current = { start: caret, end: caret }
    input.value = formatted
    input.setSelectionRange(caret, caret)
    props.onChange(removal.digits)
  }

  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        onChange={(e) => handleChange(e.currentTarget)}
        onKeyDown={handleKeyDown}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errId : undefined}
      />
      {props.error && <p id={errId} className="error">{props.error}</p>}
    </div>
  )
}
