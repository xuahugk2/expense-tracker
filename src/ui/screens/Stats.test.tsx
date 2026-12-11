import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AppState } from '../../domain/types'
import Stats from './Stats'

const state: AppState = {
  initialBalance: 0,
  purposes: [
    { id: 'food', name: 'Ăn uống', hidden: false },
    { id: 'personal', name: 'Vật dụng cá nhân', hidden: false },
    { id: 'home', name: 'Gia dụng', hidden: false },
  ],
  sources: [],
  incomes: [],
  expenses: [
    { id: 'e1', date: '2026-12-08', total: 1_000_000, note: 'Siêu thị', allocations: [
      { purposeId: 'food', amount: 200_000 }, { purposeId: 'personal', amount: 300_000 }, { purposeId: 'home', amount: 500_000 },
    ] },
    { id: 'e2', date: '2026-12-20', total: 100_000, note: '', allocations: [{ purposeId: 'food', amount: 100_000 }] },
    { id: 'e3', date: '2026-11-15', total: 999_000, note: '', allocations: [{ purposeId: 'food', amount: 999_000 }] },
  ],
  loans: [{ id: 'm', direction: 'borrow', person: 'Momo', principal: 3_000_000, repayable: 3_300_000, date: '2026-12-08' }],
  payments: [],
}

const row = (name: string) => screen.getByText(name).closest('li')!

describe('Stats', () => {
  it('shows spending by purpose for the chosen month', () => {
    render(<Stats state={state} today="2026-12-11" />)
    expect(screen.getByText('Tháng 12/2026')).toBeInTheDocument()
    expect(row('Gia dụng')).toHaveTextContent('500.000₫')
    expect(row('Ăn uống')).toHaveTextContent('300.000₫')
    expect(screen.getByText('Tổng chi theo mục đích').closest('p')).toHaveTextContent('1.100.000₫')
  })

  it('moves to the previous month with the back button', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    await userEvent.click(screen.getByRole('button', { name: 'Kỳ trước' }))
    expect(screen.getByText('Tháng 11/2026')).toBeInTheDocument()
    expect(row('Ăn uống')).toHaveTextContent('999.000₫')
    expect(screen.queryByText('Gia dụng')).not.toBeInTheDocument()
  })

  it('switches to the week containing today', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    await userEvent.click(screen.getByRole('button', { name: 'Tuần' }))
    expect(screen.getByText('Tuần 07/12 – 13/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Tổng chi theo mục đích').closest('p')).toHaveTextContent('1.000.000₫')
  })

  it('shows borrowing cost on its own line, outside the spending total', () => {
    render(<Stats state={state} today="2026-12-11" />)
    const cost = screen.getByText('Chi phí vay').closest('p')!
    expect(within(cost).getByText('300.000₫')).toBeInTheDocument()
    expect(screen.getByText('Tổng chi theo mục đích').closest('p')).not.toHaveTextContent('1.400.000₫')
  })

  it('says so when a period has no spending', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    await userEvent.click(screen.getByRole('button', { name: 'Năm' }))
    await userEvent.click(screen.getByRole('button', { name: 'Kỳ sau' }))
    expect(screen.getByText('Chưa có khoản chi trong kỳ này.')).toBeInTheDocument()
  })
})
