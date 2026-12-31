import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import TabBar, { TabIcon } from './TabBar'

describe('TabBar', () => {
  it('shows five labeled destinations and marks the selected one', () => {
    render(<TabBar tab="stats" onSelect={() => {}} onAdd={() => {}} />)
    for (const name of ['Tổng quan', 'Lịch sử', 'Thống kê', 'Vay nợ', 'Cài đặt']) {
      expect(screen.getByRole('button', { name }).textContent).toContain(name)
    }
    expect(screen.getByRole('button', { name: 'Thống kê' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Vay nợ' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeInTheDocument()
  })

  it('reports taps on a tab and on the add button', async () => {
    const onSelect = vi.fn()
    const onAdd = vi.fn()
    render(<TabBar tab="overview" onSelect={onSelect} onAdd={onAdd} />)
    await userEvent.click(screen.getByRole('button', { name: 'Vay nợ' }))
    expect(onSelect).toHaveBeenCalledWith('loans')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm khoản thu hoặc chi' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('keeps the add button between history and statistics', () => {
    render(<TabBar tab="overview" onSelect={() => {}} onAdd={() => {}} />)
    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    expect(names).toEqual(['Tổng quan', 'Lịch sử', 'Thêm khoản thu hoặc chi', 'Thống kê', 'Vay nợ', 'Cài đặt'])
  })
})

describe('settings icon', () => {
  it('has a gear outline centred on the same point as its hub', () => {
    const { container } = render(<TabIcon id="settings" />)
    const numbers = container.querySelector('path')!.getAttribute('d')!.match(/[\d.]+/g)!.map(Number)
    const middle = (axis: 0 | 1) => {
      const values = numbers.filter((_, i) => i % 2 === axis)
      return (Math.min(...values) + Math.max(...values)) / 2
    }
    expect(middle(0)).toBeCloseTo(12, 1)
    expect(middle(1)).toBeCloseTo(12, 1)
  })
})
