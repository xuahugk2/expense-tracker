import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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
  expenses: [{ id: 'e1', date: '2026-12-03', total: 1_000_000, note: '', allocations: [{ purposeId: 'x', amount: 1_000_000 }] }],
  loans: [{ id: 'l1', direction: 'lend', person: 'A', principal: 2_000_000, repayable: 2_000_000, date: '2026-12-04' }],
  payments: [],
}

describe('Overview', () => {
  it('shows money on hand, totals and income by source', () => {
    render(<Overview state={state} reload={() => {}} />)
    expect(screen.getByText('Tiền đang có').nextElementSibling).toHaveTextContent('15.000.000₫')
    expect(screen.getByText('Tổng thu').nextElementSibling).toHaveTextContent('8.000.000₫')
    expect(screen.getByText('Tổng chi').nextElementSibling).toHaveTextContent('1.000.000₫')
    const salary = screen.getByText('Lương').closest('li')!
    expect(salary).toHaveTextContent('5.000.000₫')
    expect(salary).toHaveTextContent('63%')
    expect(screen.getByText('Gia đình gửi').closest('li')).toHaveTextContent('38%')
  })

  it('invites the first entry when there is no income yet', () => {
    render(<Overview state={{ ...state, incomes: [] }} reload={() => {}} />)
    expect(screen.getByText('Chưa có khoản thu nào.')).toBeInTheDocument()
  })

  it('opens the income and spending history and comes back', async () => {
    render(<Overview state={state} reload={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Lịch sử thu chi' }))
    expect(screen.getByRole('heading', { name: 'Lịch sử thu chi' })).toBeInTheDocument()
    expect(screen.queryByText('Tiền đang có')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(screen.getByText('Tiền đang có')).toBeInTheDocument()
  })
})
