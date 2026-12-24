import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import MoneyInput from './MoneyInput'

function Harness({ initialValue = '' }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue)
  return (
    <>
      <MoneyInput label="Số tiền" value={value} onChange={setValue} />
      <output>{value}</output>
    </>
  )
}

describe('MoneyInput', () => {
  it('formats while typing and keeps only digits in state', async () => {
    render(<Harness />)
    const input = screen.getByLabelText('Số tiền')
    await userEvent.type(input, '1500000')
    expect(input).toHaveValue('1,500,000')
    expect(screen.getByText('1500000')).toBeInTheDocument()
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveAttribute('inputmode', 'numeric')
  })

  it.each(['1.500.000', '1,500,000'])('normalizes pasted grouping %s', (pasted) => {
    render(<Harness />)
    const input = screen.getByLabelText('Số tiền')
    fireEvent.change(input, { target: { value: pasted } })
    expect(input).toHaveValue('1,500,000')
    expect(screen.getByText('1500000')).toBeInTheDocument()
  })

  it('formats edit values and handles leading zeroes, invalid characters, zero, and empty input', async () => {
    render(<Harness initialValue="0001234567" />)
    const input = screen.getByLabelText('Số tiền')
    expect(input).toHaveValue('1,234,567')
    await userEvent.clear(input)
    await userEvent.type(input, '000a012')
    expect(input).toHaveValue('12')
    expect(screen.getByText('12')).toBeInTheDocument()
    await userEvent.clear(input)
    await userEvent.type(input, '0')
    expect(input).toHaveValue('0')
    expect(screen.getByText('0')).toBeInTheDocument()
    await userEvent.clear(input)
    expect(input).toHaveValue('')
  })

  it('keeps the caret in place when inserting in the middle', async () => {
    render(<Harness initialValue="1234567" />)
    const input = screen.getByLabelText('Số tiền') as HTMLInputElement
    input.focus()
    input.setSelectionRange(4, 4)
    await userEvent.keyboard('9')
    expect(input).toHaveValue('12,394,567')
    expect(screen.getByText('12394567')).toBeInTheDocument()
    expect(input.selectionStart).toBe(5)
  })

  it('deletes a neighboring digit when Backspace or Delete is pressed beside a comma', () => {
    const first = render(<Harness initialValue="12345" />)
    const input = screen.getByLabelText('Số tiền') as HTMLInputElement
    input.setSelectionRange(3, 3)
    fireEvent.keyDown(input, { key: 'Backspace' })
    expect(input).toHaveValue('1,345')
    expect(screen.getByText('1345')).toBeInTheDocument()

    first.unmount()
    render(<Harness initialValue="12345" />)
    const nextInput = screen.getByLabelText('Số tiền') as HTMLInputElement
    nextInput.setSelectionRange(2, 2)
    fireEvent.keyDown(nextInput, { key: 'Delete' })
    expect(nextInput).toHaveValue('1,245')
    expect(screen.getByText('1245')).toBeInTheDocument()
  })
})
