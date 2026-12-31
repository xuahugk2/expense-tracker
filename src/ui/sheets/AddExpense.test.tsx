import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDb } from '../../data/db'
import { addExpense, addIncome, addPurpose, addSource, hidePurpose, loadState, lockExpense, lockIncome } from '../../data/repo'
import AddExpense from './AddExpense'
import AddIncome from './AddIncome'

async function setup() {
  await addPurpose('Ăn uống')
  await addPurpose('Vật dụng cá nhân')
  await addPurpose('Gia dụng')
  const old = await addPurpose('Cũ')
  await hidePurpose(old.id)
  await addSource('Lương')
  return loadState()
}

beforeEach(async () => {
  await resetDb()
})

const amountOf = (name: string) => screen.getByText(name).closest('li')!

async function addPurposeRow(purpose: string, amount: string) {
  await userEvent.selectOptions(screen.getByLabelText('Mục đích'), purpose)
  const field = screen.getByLabelText('Số tiền mục đích')
  await userEvent.clear(field)
  await userEvent.type(field, amount)
  await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
}

describe('AddExpense', () => {
  it('splits a supermarket bill, blocks saving while money is unallocated, then saves', async () => {
    const onDone = vi.fn()
    render(<AddExpense state={await setup()} onDone={onDone} />)
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '1.000.000')
    await userEvent.type(screen.getByLabelText('Ghi chú'), 'Siêu thị')
    expect(amountOf('Chưa phân loại')).toHaveTextContent('1.000.000₫')

    await addPurposeRow('Ăn uống', '200.000')
    await addPurposeRow('Vật dụng cá nhân', '300.000')
    expect(amountOf('Chưa phân loại')).toHaveTextContent('500.000₫')

    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    expect(screen.getByText('Còn 500.000₫ chưa phân loại. Chia hết trước khi lưu.')).toBeInTheDocument()
    expect((await loadState()).expenses).toEqual([])
    expect(onDone).not.toHaveBeenCalled()

    await addPurposeRow('Gia dụng', '500.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    const [saved] = (await loadState()).expenses
    expect(saved.total).toBe(1_000_000)
    expect(saved.note).toBe('Siêu thị')
    expect(saved.allocations.map((a) => a.amount).sort()).toEqual([200_000, 300_000, 500_000])
  })

  it('rejects an amount above what is left and a repeated purpose', async () => {
    render(<AddExpense state={await setup()} onDone={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '1.000.000')
    await addPurposeRow('Ăn uống', '500.000')
    await addPurposeRow('Vật dụng cá nhân', '600.000')
    expect(screen.getByText('Chỉ còn 500.000₫ chưa phân loại.')).toBeInTheDocument()
    await addPurposeRow('Ăn uống', '100.000')
    expect(screen.getByText('Mục đích này đã có trong khoản chi.')).toBeInTheDocument()
  })

  it('autofills the whole total when the first purpose is chosen, so one tap saves', async () => {
    const onDone = vi.fn()
    render(<AddExpense state={await setup()} onDone={onDone} />)
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '1.000.000')
    await userEvent.selectOptions(screen.getByLabelText('Mục đích'), 'Ăn uống')
    expect(screen.getByLabelText('Số tiền mục đích')).toHaveValue('1,000,000')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
    expect(amountOf('Chưa phân loại')).toHaveTextContent('0₫')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect((await loadState()).expenses[0].allocations).toHaveLength(1)
  })

  it('blocks saving when the total is lowered below what was already split', async () => {
    render(<AddExpense state={await setup()} onDone={vi.fn()} />)
    const total = screen.getByLabelText('Tổng số tiền')
    await userEvent.type(total, '1.000.000')
    await addPurposeRow('Ăn uống', '1.000.000')
    await userEvent.clear(total)
    await userEvent.type(total, '400.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    expect(screen.getByText('Đã chia vượt tổng 600.000₫. Giảm bớt các mục đích.')).toBeInTheDocument()
    expect((await loadState()).expenses).toEqual([])
  })

  it('does not offer hidden purposes and rejects an invalid total', async () => {
    render(<AddExpense state={await setup()} onDone={vi.fn()} />)
    expect(screen.queryByRole('option', { name: 'Cũ' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    expect(screen.getByText('Nhập một số tiền hợp lệ, ví dụ 1.000.000.')).toBeInTheDocument()
  })
})

describe('AddExpense time', () => {
  it('defaults the time to now and saves the time the user sets', async () => {
    const onDone = vi.fn()
    render(<AddExpense state={await setup()} onDone={onDone} />)
    expect((screen.getByLabelText('Giờ') as HTMLInputElement).value).toMatch(/^\d{2}:\d{2}$/)
    fireEvent.change(screen.getByLabelText('Giờ'), { target: { value: '18:30' } })
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '100.000')
    await userEvent.selectOptions(screen.getByLabelText('Mục đích'), 'Ăn uống')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect((await loadState()).expenses[0].time).toBe('18:30')
  })
})

describe('AddIncome', () => {
  it('asks for a source and a valid amount, then saves with an optional note', async () => {
    const onDone = vi.fn()
    render(<AddIncome state={await setup()} onDone={onDone} />)
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    expect(screen.getByText('Nhập một số tiền hợp lệ, ví dụ 5.000.000.')).toBeInTheDocument()
    expect(screen.getByText('Chọn nguồn thu.')).toBeInTheDocument()
    expect((await loadState()).incomes).toEqual([])

    await userEvent.type(screen.getByLabelText('Số tiền thu'), '5.000.000')
    await userEvent.selectOptions(screen.getByLabelText('Nguồn thu'), 'Lương')
    await userEvent.type(screen.getByLabelText('Ghi chú'), 'Tháng 12')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    const [saved] = (await loadState()).incomes
    expect(saved.amount).toBe(5_000_000)
    expect(saved.note).toBe('Tháng 12')
  })
})

describe('lock on create', () => {
  it('creates a spending entry open by default and locked when asked', async () => {
    const state = await setup()
    const first = vi.fn()
    const { unmount } = render(<AddExpense state={state} onDone={first} />)
    expect(screen.getByLabelText('Chốt ngay (không sửa hoặc xóa được nữa)')).not.toBeChecked()
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '100.000')
    await userEvent.selectOptions(screen.getByLabelText('Mục đích'), 'Ăn uống')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(first).toHaveBeenCalled())
    expect((await loadState()).expenses[0].locked).toBe(false)
    unmount()

    const second = vi.fn()
    render(<AddExpense state={state} onDone={second} />)
    await userEvent.click(screen.getByLabelText('Chốt ngay (không sửa hoặc xóa được nữa)'))
    await userEvent.type(screen.getByLabelText('Tổng số tiền'), '200.000')
    await userEvent.selectOptions(screen.getByLabelText('Mục đích'), 'Ăn uống')
    await userEvent.click(screen.getByRole('button', { name: 'Thêm mục đích' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    await waitFor(() => expect(second).toHaveBeenCalled())
    expect((await loadState()).expenses.map((e) => e.locked).sort()).toEqual([false, true])
  })

  it('creates income open by default and locked when asked', async () => {
    const state = await setup()
    const onDone = vi.fn()
    render(<AddIncome state={state} onDone={onDone} />)
    expect(screen.getByLabelText('Chốt ngay (không sửa hoặc xóa được nữa)')).not.toBeChecked()
    await userEvent.click(screen.getByLabelText('Chốt ngay (không sửa hoặc xóa được nữa)'))
    await userEvent.type(screen.getByLabelText('Số tiền thu'), '5.000.000')
    await userEvent.selectOptions(screen.getByLabelText('Nguồn thu'), 'Lương')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect((await loadState()).incomes[0].locked).toBe(true)
  })
})

describe('editing', () => {
  it('hides the lock option when editing', async () => {
    const state = await setup()
    const purpose = state.purposes[0]
    const e = await addExpense({ date: '2026-12-11', total: 100_000, note: '', allocations: [{ purposeId: purpose.id, amount: 100_000 }] })
    render(<AddExpense state={state} onDone={vi.fn()} editing={e} />)
    expect(screen.queryByLabelText('Chốt ngay (không sửa hoặc xóa được nữa)')).not.toBeInTheDocument()
  })

  it('reports a locked row instead of saving an edit to it', async () => {
    const state = await setup()
    const purpose = state.purposes[0]
    const e = await addExpense({ date: '2026-12-11', total: 100_000, note: 'cũ', allocations: [{ purposeId: purpose.id, amount: 100_000 }] })
    await lockExpense(e.id)
    const onDone = vi.fn()
    render(<AddExpense state={state} onDone={onDone} editing={e} />)
    await userEvent.type(screen.getByLabelText('Ghi chú'), ' mới')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản chi' }))
    expect(await screen.findByText('Khoản này đã chốt, không thể sửa.')).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
    expect((await loadState()).expenses[0].note).toBe('cũ')
  })

  it('edits income, and reports a locked income', async () => {
    const state = await setup()
    const i = await addIncome({ date: '2026-12-01', amount: 5_000_000, sourceId: state.sources[0].id, note: '' })
    const onDone = vi.fn()
    render(<AddIncome state={state} onDone={onDone} editing={i} />)
    expect(screen.getByText('Sửa khoản thu')).toBeInTheDocument()
    const amount = screen.getByLabelText('Số tiền thu')
    await userEvent.clear(amount)
    await userEvent.type(amount, '6.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect((await loadState()).incomes[0].amount).toBe(6_000_000)

    await lockIncome(i.id)
    await userEvent.clear(amount)
    await userEvent.type(amount, '7.000.000')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    expect(await screen.findByText('Khoản này đã chốt, không thể sửa.')).toBeInTheDocument()
    expect((await loadState()).incomes[0].amount).toBe(6_000_000)
  })
})

describe('AddIncome destination', () => {
  it('defaults to the account and can put the money in cash', async () => {
    const onDone = vi.fn()
    render(<AddIncome state={await setup()} onDone={onDone} />)
    expect(screen.getByLabelText('Cộng vào')).toHaveValue('account')
    await userEvent.selectOptions(screen.getByLabelText('Cộng vào'), 'Tiền mặt')
    await userEvent.type(screen.getByLabelText('Số tiền thu'), '300.000')
    await userEvent.selectOptions(screen.getByLabelText('Nguồn thu'), 'Lương')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu khoản thu' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect((await loadState()).incomes[0].receivedIn).toBe('cash')
  })

  it('keeps the chosen destination when editing', async () => {
    const state = await setup()
    const income = await addIncome({ date: '2026-12-01', amount: 1_000, sourceId: state.sources[0].id, note: '', receivedIn: 'cash' })
    render(<AddIncome state={state} onDone={vi.fn()} editing={income} />)
    expect(screen.getByLabelText('Cộng vào')).toHaveValue('cash')
  })
})
