import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../../data/db'
import { addLoan, addPayment, loadState } from '../../data/repo'
import type { AppState } from '../../domain/types'
import Loans from './Loans'

function Harness({ initial }: { initial: AppState }) {
  const [state, setState] = useState(initial)
  return <Loans state={state} reload={async () => setState(await loadState())} />
}

async function seed() {
  const a = await addLoan({ direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-01' })
  await addPayment({ loanId: a.id, date: '2026-12-05', amount: 500_000 })
  await addLoan({ direction: 'borrow', person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-02' })
  return loadState()
}

const card = (name: string) => screen.getByText(name).closest('article')!

beforeEach(async () => {
  await resetDb()
})

describe('totals and cards', () => {
  it('shows both totals and what is still owed on each loan', async () => {
    render(<Harness initial={await seed()} />)
    expect(screen.getByText('Người khác nợ bạn').nextElementSibling).toHaveTextContent('1.500.000₫')
    expect(screen.getByText('Bạn đang nợ').nextElementSibling).toHaveTextContent('3.300.000₫')
    expect(card('A')).toHaveTextContent('còn 1.500.000₫')
    expect(card('Momo')).toHaveTextContent('còn 3.300.000₫')
  })
})

describe('adding loans', () => {
  it('rejects a repayable amount below the amount borrowed, writing nothing', async () => {
    render(<Harness initial={await loadState()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Đi vay mới' }))
    await userEvent.type(screen.getByLabelText('Người liên quan'), 'Momo')
    await userEvent.type(screen.getByLabelText('Số tiền vay'), '3.000.000')
    await userEvent.type(screen.getByLabelText('Số tiền phải trả'), '2.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản vay' }))
    expect(screen.getByText('Số tiền phải trả không được nhỏ hơn số tiền vay.')).toBeInTheDocument()
    expect((await loadState()).loans).toEqual([])
  })

  it('saves a borrowed loan with both numbers', async () => {
    render(<Harness initial={await loadState()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Đi vay mới' }))
    await userEvent.type(screen.getByLabelText('Người liên quan'), 'Momo')
    await userEvent.type(screen.getByLabelText('Số tiền vay'), '3.000.000')
    await userEvent.type(screen.getByLabelText('Số tiền phải trả'), '3.300.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản vay' }))
    await waitFor(() => expect(card('Momo')).toHaveTextContent('còn 3.300.000₫'))
    const [loan] = (await loadState()).loans
    expect(loan).toMatchObject({ direction: 'borrow', principal: 3_000_000, repayable: 3_300_000 })
  })

  it('defaults the amount to get back to the amount lent', async () => {
    render(<Harness initial={await loadState()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cho vay mới' }))
    await userEvent.type(screen.getByLabelText('Người liên quan'), 'B')
    await userEvent.type(screen.getByLabelText('Số tiền cho vay'), '1.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản cho vay' }))
    await waitFor(async () => expect((await loadState()).loans).toHaveLength(1))
    expect((await loadState()).loans[0]).toMatchObject({ direction: 'lend', principal: 1_000_000, repayable: 1_000_000 })
  })
})

describe('payments', () => {
  it('blocks overpaying, then settling moves the loan to the history with its details', async () => {
    render(<Harness initial={await seed()} />)
    await userEvent.click(within(card('A')).getByRole('button', { name: 'Ghi lần trả' }))
    const field = screen.getByLabelText('Số tiền trả')
    await userEvent.type(field, '2.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần trả' }))
    expect(screen.getByText('Chỉ còn nợ 1.500.000₫.')).toBeInTheDocument()

    await userEvent.clear(field)
    await userEvent.type(field, '1.500.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần trả' }))
    await waitFor(() => expect(screen.queryByText('A')).not.toBeInTheDocument())
    expect(screen.getByText('Người khác nợ bạn').nextElementSibling).toHaveTextContent('0₫')

    await userEvent.click(screen.getByRole('button', { name: 'Lịch sử (1)' }))
    const history = card('A')
    expect(history).toHaveTextContent('Số tiền vay 2.000.000₫')
    expect(history).toHaveTextContent('Số tiền phải trả 2.000.000₫')
    expect(history).toHaveTextContent('Ngày vay 01/12/2026')
    expect(history).toHaveTextContent('500.000₫')
    expect(history).toHaveTextContent('1.500.000₫')
  })

  it('deleting a payment restores the amount owed', async () => {
    render(<Harness initial={await seed()} />)
    await userEvent.click(within(card('A')).getByRole('button', { name: 'Xóa lần trả' }))
    await waitFor(() => expect(card('A')).toHaveTextContent('còn 2.000.000₫'))
  })

  it('editing a payment is validated against what remains without that payment', async () => {
    render(<Harness initial={await seed()} />)
    await userEvent.click(within(card('A')).getByRole('button', { name: 'Sửa lần trả' }))
    const field = screen.getByLabelText('Số tiền trả')
    expect(field).toHaveValue('500.000')
    await userEvent.clear(field)
    await userEvent.type(field, '2.500.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần trả' }))
    expect(screen.getByText('Chỉ còn nợ 2.000.000₫.')).toBeInTheDocument()
    await userEvent.clear(field)
    await userEvent.type(field, '1.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu lần trả' }))
    await waitFor(() => expect(card('A')).toHaveTextContent('còn 1.000.000₫'))
  })
})

describe('deleting loans', () => {
  it('refuses when payments exist, and deletes a loan without any', async () => {
    render(<Harness initial={await seed()} />)
    await userEvent.click(within(card('A')).getByRole('button', { name: 'Xóa khoản' }))
    expect(within(card('A')).getByText('Khoản này đã có lần trả. Xóa các lần trả trước.')).toBeInTheDocument()
    expect((await loadState()).loans).toHaveLength(2)

    await userEvent.click(within(card('Momo')).getByRole('button', { name: 'Xóa khoản' }))
    await waitFor(() => expect(screen.queryByText('Momo')).not.toBeInTheDocument())
    expect((await loadState()).loans).toHaveLength(1)
  })
})

describe('motion', () => {
  it('rises the totals first and then each open loan, never more than eight in all', () => {
    const loans = Array.from({ length: 10 }, (_, i) => ({
      id: `l${i}`, direction: 'lend' as const, person: `Người ${i}`, principal: 1_000_000, repayable: 1_000_000, date: '2026-12-01',
    }))
    const state: AppState = { initialBalance: 0, purposes: [], sources: [], incomes: [], expenses: [], loans, payments: [] }
    const { container } = render(<Loans state={state} reload={() => {}} />)
    const order = Array.from(container.querySelectorAll<HTMLElement>('.rise')).map((e) => e.style.getPropertyValue('--i'))
    expect(order).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
  })
})
