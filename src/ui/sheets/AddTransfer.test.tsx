import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDb } from '../../data/db'
import { loadState, setInitialBalance, setInitialCashBalance } from '../../data/repo'
import AddTransfer from './AddTransfer'

beforeEach(async () => {
  await resetDb()
})

describe('AddTransfer', () => {
  it('creates a locked withdrawal with a zero fee by default', async () => {
    await setInitialBalance(5_000)
    const onDone = vi.fn()
    render(<AddTransfer onDone={onDone} />)
    expect(screen.getByLabelText('Phí rút')).toHaveValue('0')
    await userEvent.type(screen.getByLabelText('Số tiền'), '5.000')
    await userEvent.type(screen.getByLabelText('Ghi chú'), 'ATM')
    await userEvent.click(screen.getByLabelText('Chốt ngay'))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần chuyển' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
    expect((await loadState()).transfers).toMatchObject([
      { direction: 'withdraw', amount: 5_000, fee: 0, note: 'ATM', locked: true },
    ])
  })

  it('hides the fee for deposits and reports a storage limit under the amount field', async () => {
    await setInitialCashBalance(1_000)
    render(<AddTransfer onDone={vi.fn()} />)
    await userEvent.selectOptions(screen.getByLabelText('Chiều chuyển'), 'deposit')
    expect(screen.queryByLabelText('Phí rút')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Số tiền'), '1.001')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần chuyển' }))
    expect(await screen.findByText('Số tiền vượt quá Tiền mặt hiện có.')).toBeInTheDocument()
    expect(screen.getByLabelText('Số tiền')).toHaveAttribute('aria-invalid', 'true')
    expect((await loadState()).transfers).toEqual([])
  })
})
