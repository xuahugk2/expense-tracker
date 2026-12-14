import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import TabBar from './TabBar'

describe('TabBar', () => {
  it('shows four icon-only tabs by accessible name and marks the selected one', () => {
    render(<TabBar tab="stats" onSelect={() => {}} onAdd={() => {}} />)
    for (const name of ['Tổng quan', 'Thống kê', 'Vay nợ', 'Cài đặt']) {
      expect(screen.getByRole('button', { name }).textContent).toBe('')
    }
    expect(screen.getByRole('button', { name: 'Thống kê' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Vay nợ' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeInTheDocument()
  })

  it('reports taps on a tab and on the plus button', async () => {
    const onSelect = vi.fn()
    const onAdd = vi.fn()
    render(<TabBar tab="overview" onSelect={onSelect} onAdd={onAdd} />)
    await userEvent.click(screen.getByRole('button', { name: 'Vay nợ' }))
    expect(onSelect).toHaveBeenCalledWith('loans')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm khoản thu hoặc chi' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('keeps the plus button between the second and third tab', () => {
    render(<TabBar tab="overview" onSelect={() => {}} onAdd={() => {}} />)
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(names).toEqual(['Tổng quan', 'Thống kê', 'Thêm khoản thu hoặc chi', 'Vay nợ', 'Cài đặt'])
  })
})
