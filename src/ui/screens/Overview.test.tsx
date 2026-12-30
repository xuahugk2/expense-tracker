import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AppState } from '../../domain/types'
import Overview from './Overview'

const state: AppState = {
  initialBalance: 10_000_000,
  purposes: [],
  sources: [{ id: 's1', name: 'Lương', hidden: false }, { id: 's2', name: 'Gia đình gửi', hidden: false }],
  incomes: [
    { id: 'i1', date: '2026-12-01', amount: 5_000_000, sourceId: 's1', note: '' },
    { id: 'i2', date: '2026-12-02', amount: 3_000_000, sourceId: 's2', note: '' },
  ],
  expenses: [{ id: 'e1', date: '2026-12-03', total: 1_000_000, note: '', allocations: [{ purposeId: 'x', amount: 1_000_000 }], locked: true }],
  loans: [{ id: 'l1', direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-04' }],
  payments: [],
}

const renderOverview = (overrides: Partial<ComponentProps<typeof Overview>> = {}) =>
  render(<Overview state={state} reload={() => {}} onOpenLoans={() => {}} onOpenHistory={() => {}} {...overrides} />)

describe('Overview', () => {
  it('shows the combined balance, account and cash balances, totals and income by source', () => {
    renderOverview()
    expect(document.querySelector('.hero-balance')).toHaveTextContent('15.000.000₫')
    expect(screen.getByText('Trong tài khoản').nextElementSibling).toHaveTextContent('15.000.000₫')
    expect(screen.getByText('Tiền mặt').nextElementSibling).toHaveTextContent('0₫')
    expect(screen.getByText('Tổng thu').nextElementSibling).toHaveTextContent('8.000.000₫')
    expect(screen.getByText('Tổng chi').nextElementSibling).toHaveTextContent('1.000.000₫')
    const salary = screen.getByText('Lương').closest('li')!
    expect(salary).toHaveTextContent('5.000.000₫')
    expect(salary).toHaveTextContent('63%')
    expect(screen.getByText('Gia đình gửi').closest('li')).toHaveTextContent('38%')
  })

  it('invites the first entry when there is no income yet', () => {
    renderOverview({ state: { ...state, incomes: [] } })
    expect(screen.getByText('Chưa có khoản thu nào.')).toBeInTheDocument()
  })

  it('opens transaction history from the dashboard', async () => {
    const onOpenHistory = vi.fn()
    renderOverview({ onOpenHistory })
    await userEvent.click(screen.getByRole('button', { name: /Xem lịch sử giao dịch/ }))
    expect(onOpenHistory).toHaveBeenCalledOnce()
  })

  it('shows what is lent and owed and opens Loans on tap', async () => {
    const onOpenLoans = vi.fn()
    renderOverview({ onOpenLoans })
    expect(screen.getByText('Người khác nợ bạn').nextElementSibling).toHaveTextContent('2.000.000₫')
    expect(screen.getByText('Bạn đang nợ').nextElementSibling).toHaveTextContent('0₫')
    await userEvent.click(screen.getByRole('button', { name: /Vay và cho vay/ }))
    expect(onOpenLoans).toHaveBeenCalledTimes(1)
  })

  it('offers the transfer action from the overview', async () => {
    const onOpenTransfer = vi.fn()
    renderOverview({ onOpenTransfer })
    await userEvent.click(screen.getAllByRole('button', { name: /Chuyển tiền/ })[0])
    expect(onOpenTransfer).toHaveBeenCalledOnce()
  })

  it('lets the balance rise first, with no delay', () => {
    const { container } = renderOverview()
    const first = container.querySelector('.rise') as HTMLElement
    expect(first).toHaveTextContent('TỔNG SỐ DƯ')
    expect(first.style.getPropertyValue('--i')).toBe('0')
    expect(container.querySelectorAll('.rise').length).toBeLessThanOrEqual(8)
  })
})
