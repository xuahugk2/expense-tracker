import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../../data/db'
import { addExpense, addIncome, addPurpose, addSource, loadState, lockExpense, lockIncome } from '../../data/repo'
import type { AppState } from '../../domain/types'
import History from './History'

function Harness({ initial, onBack = () => {} }: { initial: AppState; onBack?: () => void }) {
  const [state, setState] = useState(initial)
  return <History state={state} reload={async () => setState(await loadState())} onBack={onBack} />
}

async function seed() {
  const food = await addPurpose('Ăn uống')
  const home = await addPurpose('Gia dụng')
  const salary = await addSource('Lương')
  const i1 = await addIncome({ date: '2026-12-10', amount: 5_000_000, sourceId: salary.id, note: 'Tháng 12' })
  const i2 = await addIncome({ date: '2026-12-01', amount: 1_000_000, sourceId: salary.id, note: 'Thưởng' })
  const e1 = await addExpense({
    date: '2026-12-08', time: '18:30', total: 700_000, note: 'Siêu thị',
    allocations: [{ purposeId: food.id, amount: 200_000 }, { purposeId: home.id, amount: 500_000 }],
  })
  const e2 = await addExpense({ date: '2026-12-05', time: '09:00', total: 50_000, note: '', allocations: [{ purposeId: food.id, amount: 50_000 }] })
  await lockIncome(i2.id)
  await lockExpense(e2.id)
  return { state: await loadState(), i1, i2, e1, e2 }
}

const row = (text: string) => screen.getByText(text).closest('li')!

beforeEach(async () => {
  await resetDb()
})

describe('History list', () => {
  it('lists income and spending together, newest first, with their details', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items[0]).toHaveTextContent('Tháng 12')
    expect(items[0]).toHaveTextContent('Lương')
    expect(items[0]).toHaveTextContent('5.000.000₫')
    expect(items[0]).toHaveTextContent('10/12/2026')
    expect(items[1]).toHaveTextContent('Siêu thị')
    expect(items[1]).toHaveTextContent('700.000₫')
    expect(items[1]).toHaveTextContent('Ăn uống 200.000₫')
    expect(items[1]).toHaveTextContent('Gia dụng 500.000₫')
    expect(items[1]).toHaveTextContent('08/12/2026')
    expect(items[2]).toHaveTextContent('05/12/2026')
    expect(screen.queryByText(/\d{2}:\d{2}/)).not.toBeInTheDocument()
    expect(items[3]).toHaveTextContent('Thưởng')
  })

  it('shows the lock state: open rows can be acted on, locked rows cannot', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    const open = within(row('Siêu thị'))
    expect(open.queryByText('Đã chốt')).not.toBeInTheDocument()
    for (const name of ['Sửa', 'Xóa', 'Chốt']) expect(open.getByRole('button', { name })).toBeInTheDocument()
    const locked = within(row('Thưởng'))
    expect(locked.getByText('Đã chốt')).toBeInTheDocument()
    for (const name of ['Sửa', 'Xóa', 'Chốt']) expect(locked.queryByRole('button', { name })).not.toBeInTheDocument()
  })

  it('filters by income or spending', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(screen.getByRole('button', { name: 'Thu' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText('Siêu thị')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Chi' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText('Thưởng')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tất cả' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })

  it('filters unconfirmed expenses and shows their total independently of the active filter', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)

    const summary = screen.getByRole('region', { name: 'Tổng chi chưa chốt' })
    expect(within(summary).getByText('700.000₫')).toBeInTheDocument()
    expect(within(summary).getByText('1 khoản chi chưa chốt')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Chi chưa chốt' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('Siêu thị')).toBeInTheDocument()
    expect(screen.queryByText('50.000₫')).not.toBeInTheDocument()
    expect(within(summary).getByText('700.000₫')).toBeInTheDocument()
  })

  it('says so when there is nothing yet, and goes back', async () => {
    const onBack = vi.fn()
    render(<Harness initial={await loadState()} onBack={onBack} />)
    expect(screen.getByText('Chưa có khoản thu chi nào.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(onBack).toHaveBeenCalled()
  })
})

describe('deleting', () => {
  it('asks for confirmation on the page, can be cancelled, then deletes', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Xóa' }))
    expect(within(row('Siêu thị')).getByRole('button', { name: 'Xác nhận xóa' })).toBeInTheDocument()
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Hủy' }))
    expect(within(row('Siêu thị')).getByRole('button', { name: 'Xóa' })).toBeInTheDocument()
    expect((await loadState()).expenses).toHaveLength(2)

    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Xóa' }))
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Xác nhận xóa' }))
    await waitFor(() => expect(screen.queryByText('Siêu thị')).not.toBeInTheDocument())
    expect((await loadState()).expenses).toHaveLength(1)
  })

  it('shows the error and refreshes the row when it was locked in the meantime', async () => {
    const { state, e1 } = await seed()
    render(<Harness initial={state} />)
    await lockExpense(e1.id)
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Xóa' }))
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Xác nhận xóa' }))
    expect(await screen.findByText('Khoản này đã chốt, không thể xóa.')).toBeInTheDocument()
    await waitFor(() => expect(within(row('Siêu thị')).getByText('Đã chốt')).toBeInTheDocument())
    expect((await loadState()).expenses).toHaveLength(2)
  })
})

describe('locking', () => {
  it('warns that it cannot be undone, then locks the row', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(within(row('Tháng 12')).getByRole('button', { name: 'Chốt' }))
    expect(screen.getByText('Chốt rồi sẽ không sửa hoặc xóa được nữa.')).toBeInTheDocument()
    await userEvent.click(within(row('Tháng 12')).getByRole('button', { name: 'Xác nhận chốt' }))
    await waitFor(() => expect(within(row('Tháng 12')).getByText('Đã chốt')).toBeInTheDocument())
    expect(within(row('Tháng 12')).queryByRole('button', { name: 'Sửa' })).not.toBeInTheDocument()
    expect((await loadState()).incomes.find((i) => i.note === 'Tháng 12')?.locked).toBe(true)
  })
})

describe('editing', () => {
  it('edits a spending entry in place', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(within(row('Siêu thị')).getByRole('button', { name: 'Sửa' }))
    expect(screen.getByText('Sửa khoản chi')).toBeInTheDocument()
    expect(screen.getByLabelText('Tổng số tiền')).toHaveValue('700,000')
    const note = screen.getByLabelText('Ghi chú')
    await userEvent.clear(note)
    await userEvent.type(note, 'Siêu thị lớn')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(screen.getByText('Siêu thị lớn')).toBeInTheDocument())
    expect(screen.queryByText('Sửa khoản chi')).not.toBeInTheDocument()
    expect((await loadState()).expenses.find((e) => e.total === 700_000)?.note).toBe('Siêu thị lớn')
  })

  it('edits an income entry in place', async () => {
    const { state } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(within(row('Tháng 12')).getByRole('button', { name: 'Sửa' }))
    const amount = screen.getByLabelText('Số tiền thu')
    expect(amount).toHaveValue('5,000,000')
    await userEvent.clear(amount)
    await userEvent.type(amount, '6.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    await waitFor(() => expect(within(row('Tháng 12')).getByText('6.000.000₫')).toBeInTheDocument())
    expect((await loadState()).incomes.find((i) => i.note === 'Tháng 12')?.amount).toBe(6_000_000)
  })

  it('does not write anything for a row that is locked in the database', async () => {
    const { state, i1 } = await seed()
    render(<Harness initial={state} />)
    await userEvent.click(within(row('Tháng 12')).getByRole('button', { name: 'Sửa' }))
    await lockIncome(i1.id)
    await userEvent.clear(screen.getByLabelText('Số tiền thu'))
    await userEvent.type(screen.getByLabelText('Số tiền thu'), '9.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    expect(await screen.findByText('Khoản này đã chốt, không thể sửa.')).toBeInTheDocument()
    expect((await db.incomes.toArray()).find((i) => i.id === i1.id)?.amount).toBe(5_000_000)
  })
})

describe('motion', () => {
  it('only the first eight rows rise, in order', () => {
    const incomes = Array.from({ length: 10 }, (_, i) => ({
      id: `i${i}`, date: `2026-12-${String(10 - i).padStart(2, '0')}`, amount: 1000 * (i + 1), sourceId: 's', note: `ghi chú ${i}`,
    }))
    const state: AppState = {
      initialBalance: 0, purposes: [], sources: [{ id: 's', name: 'Lương', hidden: false }], incomes, expenses: [], loans: [], payments: [],
    }
    render(<History state={state} reload={() => {}} onBack={() => {}} />)
    const rows = screen.getAllByRole('listitem')
    expect(rows.map((r) => r.classList.contains('rise'))).toEqual([true, true, true, true, true, true, true, true, false, false])
    expect(rows.slice(0, 8).map((r) => r.style.getPropertyValue('--i'))).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
  })
})

describe('cash income in history', () => {
  it('is tagged as cash', async () => {
    const source = await addSource('Lương')
    await addIncome({ date: '2026-12-01', amount: 1_000, sourceId: source.id, note: '', receivedIn: 'cash' })
    render(<Harness initial={await loadState()} />)
    expect(screen.getByText('Tiền mặt')).toBeInTheDocument()
  })
})
