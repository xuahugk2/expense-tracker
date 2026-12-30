import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App shell', () => {
  it('renders five navigation destinations and the add button', () => {
    render(<App />)
    for (const name of ['Tổng quan', 'Lịch sử', 'Thống kê', 'Vay nợ', 'Cài đặt']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: 'Thêm khoản thu hoặc chi' })).toBeInTheDocument()
  })

  it('marks the selected tab', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Thống kê' }))
    expect(screen.getByRole('button', { name: 'Thống kê' })).toHaveAttribute('aria-current', 'page')
  })

  it('opens the add chooser from the plus button', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Thêm khoản thu hoặc chi' }))
    expect(screen.getByRole('button', { name: 'Thêm khoản chi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm khoản thu' })).toBeInTheDocument()
  })

  it('opens Loans from the lent and owed summary on the overview', async () => {
    render(<App />)
    await userEvent.click(await screen.findByRole('button', { name: /^Vay và cho vay/ }))
    expect(await screen.findByRole('heading', { name: 'Vay nợ' })).toBeInTheDocument()
  })

  it('opens the dedicated history destination', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Lịch sử' }))
    expect(await screen.findByRole('heading', { name: 'Lịch sử thu chi' })).toBeInTheDocument()
  })

  it('closes the chooser from the backdrop but keeps a form open when tapping outside it', async () => {
    render(<App />)
    const plus = screen.getByRole('button', { name: 'Thêm khoản thu hoặc chi' })
    await userEvent.click(plus)
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await userEvent.click(plus)
    await userEvent.click(screen.getByRole('button', { name: 'Thêm khoản chi' }))
    await screen.findByRole('button', { name: 'Lưu khoản chi' })
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('opens Settings from the top bar shortcut used on small screens', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Mở cài đặt' }))
    expect(await screen.findByRole('heading', { name: 'Cài đặt' })).toBeInTheDocument()
  })
})
