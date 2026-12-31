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
    { id: 'e1', date: '2026-12-08', time: '18:30', total: 1_000_000, note: 'Siêu thị', allocations: [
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

  it('shows no progress bars next to the purposes', () => {
    const { container } = render(<Stats state={state} today="2026-12-11" />)
    expect(container.querySelector('.bar-track')).toBeNull()
  })

  it('opens the history of a purpose: each spend with amount, date and note', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    expect(screen.queryByText('Siêu thị')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Ăn uống/ }))
    const items = within(row('Ăn uống')).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('100.000₫')
    expect(items[0]).toHaveTextContent('20/12/2026')
    expect(items[0]).not.toHaveTextContent(':')
    expect(items[1]).toHaveTextContent('200.000₫')
    expect(items[1]).toHaveTextContent('08/12/2026')
    expect(screen.queryByText(/\d{2}:\d{2}/)).not.toBeInTheDocument()
    expect(items[1]).toHaveTextContent('Siêu thị')
    await userEvent.click(screen.getByRole('button', { name: /Ăn uống/ }))
    expect(screen.queryByText('Siêu thị')).not.toBeInTheDocument()
  })

  it('keeps the history in step with the chosen period', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    await userEvent.click(screen.getByRole('button', { name: 'Tuần' }))
    await userEvent.click(screen.getByRole('button', { name: /Ăn uống/ }))
    const items = within(row('Ăn uống')).getAllByRole('listitem')
    expect(items).toHaveLength(1)
    expect(items[0]).toHaveTextContent('08/12/2026')
    await userEvent.click(screen.getByRole('button', { name: 'Kỳ trước' }))
    expect(screen.queryByText('Ăn uống')).not.toBeInTheDocument()
  })

  it('also works day by day', async () => {
    render(<Stats state={state} today="2026-12-11" />)
    await userEvent.click(screen.getByRole('button', { name: 'Ngày' }))
    expect(screen.getByText('Ngày 11/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Chưa có khoản chi trong kỳ này.')).toBeInTheDocument()
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'Kỳ trước' }))
    expect(screen.getByText('Ngày 08/12/2026')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Gia dụng/ }))
    expect(within(row('Gia dụng')).getByRole('listitem')).toHaveTextContent('500.000₫')
  })

  it('shows withdrawal fees separately from purpose spending', () => {
    render(<Stats state={{
      ...state,
      transfers: [
        { id: 't1', direction: 'withdraw', date: '2026-12-02', amount: 1_000, fee: 25, note: '' },
        { id: 't2', direction: 'deposit', date: '2026-12-03', amount: 1_000, fee: 0, note: '' },
      ],
    }} today="2026-12-08" />)
    expect(screen.getByText('Phí rút tiền').nextElementSibling).toHaveTextContent('25₫')
    expect(screen.getByText('Tổng chi theo mục đích').nextElementSibling).toHaveTextContent('1.100.000₫')
  })

  it('rises its blocks in order, starting with no delay, and never more than eight', () => {
    const { container } = render(<Stats state={state} today="2026-12-11" />)
    const order = Array.from(container.querySelectorAll<HTMLElement>('.rise')).map((e) => e.style.getPropertyValue('--i'))
    expect(order).toEqual(['0', '1', '2', '3', '4'])
  })
})
