import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportBackup } from '../../data/backup'
import { resetDb } from '../../data/db'
import { addExpense, addPurpose, loadState, setInitialBalance } from '../../data/repo'
import type { AppState } from '../../domain/types'
import Settings from './Settings'

const blank: AppState = { initialBalance: 0, purposes: [], sources: [], incomes: [], expenses: [], loans: [], payments: [] }

function Harness({ initial = blank, reload }: { initial?: AppState; reload?: () => void }) {
  const [state, setState] = useState(initial)
  return (
    <Settings
      state={state}
      reload={async () => {
        reload?.()
        setState(await loadState())
      }}
    />
  )
}

beforeEach(async () => {
  await resetDb()
  URL.createObjectURL = vi.fn(() => 'blob:test')
  URL.revokeObjectURL = vi.fn()
})

describe('initial balance', () => {
  it('shows an error under the field and writes nothing for invalid input', async () => {
    const reload = vi.fn()
    render(<Harness reload={reload} />)
    await userEvent.type(screen.getByLabelText('Số dư ban đầu'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu số dư ban đầu' }))
    expect(screen.getByText('Nhập một số tiền hợp lệ, ví dụ 5.000.000.')).toBeInTheDocument()
    expect((await loadState()).initialBalance).toBe(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('saves a valid amount and reloads', async () => {
    const reload = vi.fn()
    render(<Harness reload={reload} />)
    await userEvent.type(screen.getByLabelText('Số dư ban đầu'), '5.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu số dư ban đầu' }))
    await waitFor(() => expect(reload).toHaveBeenCalled())
    expect((await loadState()).initialBalance).toBe(5_000_000)
  })

  it('accepts zero as a starting balance', async () => {
    const reload = vi.fn()
    render(<Harness reload={reload} />)
    await userEvent.type(screen.getByLabelText('Số dư ban đầu'), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu số dư ban đầu' }))
    await waitFor(() => expect(reload).toHaveBeenCalled())
  })
})

describe('purposes', () => {
  it('adds a purpose and hides it from the active list', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('Tên mục đích mới'), 'Ăn uống')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
    expect(await screen.findByText('Ăn uống')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn Ăn uống' }))
    await waitFor(() => expect(screen.queryByText('Ăn uống')).not.toBeInTheDocument())
    expect((await loadState()).purposes[0].hidden).toBe(true)
  })
})

describe('backup', () => {
  it('shows that nothing was backed up yet, then the time after an export', async () => {
    render(<Harness />)
    expect(screen.getByText('Lần sao lưu gần nhất: Chưa sao lưu')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Xuất sao lưu' }))
    await waitFor(() => expect(screen.queryByText('Lần sao lưu gần nhất: Chưa sao lưu')).not.toBeInTheDocument())
  })

  it('reports a broken file and leaves data untouched', async () => {
    await setInitialBalance(7_000_000)
    render(<Harness initial={await loadState()} />)
    const file = new File(['not json'], 'x.json', { type: 'application/json' })
    await userEvent.upload(screen.getByLabelText('Chọn file sao lưu'), file)
    expect(await screen.findByText('File sao lưu không đọc được.')).toBeInTheDocument()
    expect((await loadState()).initialBalance).toBe(7_000_000)
  })

  it('asks for confirmation on the page, then restores a valid file', async () => {
    const p = await addPurpose('Ăn uống')
    await addExpense({ date: '2026-12-01', total: 100_000, note: '', allocations: [{ purposeId: p.id, amount: 100_000 }] })
    const json = await exportBackup()
    await resetDb()
    render(<Harness />)
    await userEvent.upload(screen.getByLabelText('Chọn file sao lưu'), new File([json], 'b.json'))
    expect(await screen.findByText('Nhập sao lưu sẽ thay thế toàn bộ dữ liệu hiện tại.')).toBeInTheDocument()
    expect((await loadState()).expenses).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận nhập' }))
    await waitFor(async () => expect((await loadState()).expenses).toHaveLength(1))
  })
})

describe('app version', () => {
  it('shows which version is running', () => {
    render(<Harness initial={blank} />)
    expect(screen.getByText(/^Phiên bản \d+\.\d+\.\d+$/)).toBeInTheDocument()
  })
})

describe('motion', () => {
  it('rises its four blocks in order', () => {
    const { container } = render(<Harness initial={blank} />)
    const order = Array.from(container.querySelectorAll<HTMLElement>('.rise')).map((e) => e.style.getPropertyValue('--i'))
    expect(order).toEqual(['0', '1', '2', '3', '4'])
  })
})
