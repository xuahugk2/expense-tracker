import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Sheet from './Sheet'

describe('Sheet', () => {
  it('shows its children in a labelled dialog', () => {
    render(<Sheet label="Thêm khoản" onClose={() => {}}><p>nội dung</p></Sheet>)
    expect(screen.getByRole('dialog', { name: 'Thêm khoản' })).toHaveTextContent('nội dung')
  })

  it('closes from the backdrop but not from a tap inside', async () => {
    const onClose = vi.fn()
    render(<Sheet label="Thêm khoản" onClose={onClose}><p>nội dung</p></Sheet>)
    await userEvent.click(screen.getByText('nội dung'))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('can ignore taps on the backdrop so a half-filled form is not lost', async () => {
    const onClose = vi.fn()
    render(<Sheet label="Thêm khoản" onClose={onClose} closeOnBackdrop={false}><p>nội dung</p></Sheet>)
    await userEvent.click(screen.getByRole('dialog').parentElement!)
    expect(onClose).not.toHaveBeenCalled()
  })
})
