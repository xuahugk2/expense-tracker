import { useState } from 'react'
import { addExpense, updateExpense } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { unallocated, validateAddAllocation, validateSave } from '../../domain/allocation'
import { formatVnd, parseVnd } from '../../domain/money'
import type { Allocation, AppState, Expense } from '../../domain/types'
import MoneyInput from '../components/MoneyInput'

const plain = (n: number) => formatVnd(n).replace('₫', '')

function nowTime(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function AddExpense(props: {
  state: AppState
  onDone: () => void | Promise<void>
  editing?: Expense
}) {
  const { editing } = props
  const [total, setTotal] = useState(editing ? plain(editing.total) : '')
  const [date, setDate] = useState(editing?.date ?? toIsoDate(new Date()))
  const [time, setTime] = useState(editing ? (editing.time ?? '') : nowTime())
  const [note, setNote] = useState(editing?.note ?? '')
  const [paidFrom, setPaidFrom] = useState<'account' | 'cash'>(editing?.paidFrom ?? 'account')
  const [allocations, setAllocations] = useState<Allocation[]>(editing?.allocations ?? [])
  const [purposeId, setPurposeId] = useState('')
  const [amount, setAmount] = useState('')
  const [totalError, setTotalError] = useState('')
  const [purposeError, setPurposeError] = useState('')
  const [rowError, setRowError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [lockNow, setLockNow] = useState(false)

  const totalValue = parseVnd(total) ?? 0
  const left = unallocated(totalValue, allocations)
  const choices = props.state.purposes.filter((p) => !p.hidden)
  const nameOf = (id: string) => props.state.purposes.find((p) => p.id === id)?.name ?? id

  const choosePurpose = (id: string) => {
    setPurposeId(id)
    setPurposeError('')
    setRowError('')
    setAmount(id && left > 0 ? plain(left) : '')
  }

  const addRow = () => {
    setRowError('')
    setPurposeError('')
    if (!purposeId) return setPurposeError('Chọn mục đích.')
    if (parseVnd(total) === null) return setRowError('Nhập tổng số tiền trước.')
    const value = parseVnd(amount)
    if (value === null) return setRowError('Nhập một số tiền hợp lệ, ví dụ 200.000.')
    const candidate = { purposeId, amount: value }
    const problem = validateAddAllocation(totalValue, allocations, candidate)
    if (problem) return setRowError(problem)
    setAllocations([...allocations, candidate])
    setPurposeId('')
    setAmount('')
    setSaveError('')
  }

  const save = async () => {
    setSaveError('')
    const value = parseVnd(total)
    if (value === null) {
      setTotalError('Nhập một số tiền hợp lệ, ví dụ 1.000.000.')
      return
    }
    setTotalError('')
    const problem = validateSave(value, allocations)
    if (problem) {
      setSaveError(problem)
      return
    }
    const payload = { date, ...(time ? { time } : {}), total: value, note, allocations, paidFrom }
    if (editing) {
      const failure = await updateExpense({ ...payload, id: editing.id })
      if (failure) {
        setTotalError(failure)
        return
      }
    } else {
      try {
        await addExpense({ ...payload, locked: lockNow })
      } catch (error) {
        setTotalError(error instanceof Error ? error.message : 'Không lưu được khoản chi.')
        return
      }
    }
    await props.onDone()
  }

  return (
    <div className="sheet-form">
      <h2>{editing ? 'Sửa khoản chi' : 'Thêm khoản chi'}</h2>
      <MoneyInput label="Tổng số tiền" value={total} onChange={setTotal} error={totalError} />
      <div className="field">
        <label htmlFor="expense-paid-from">Trừ từ</label>
        <select id="expense-paid-from" value={paidFrom} onChange={(e) => setPaidFrom(e.target.value === 'cash' ? 'cash' : 'account')}>
          <option value="account">Tiền đang có</option>
          <option value="cash">Tiền mặt</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="expense-date">Ngày</label>
        <input id="expense-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="expense-time">Giờ</label>
        <input id="expense-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="expense-note">Ghi chú</label>
        <input id="expense-note" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <h3>Chia theo mục đích</h3>
      <ul className="plain-list">
        {allocations.map((a) => (
          <li key={a.purposeId}>
            <span>{nameOf(a.purposeId)}</span>
            <span>{formatVnd(a.amount)}</span>
            <button
              type="button"
              aria-label={`Bỏ ${nameOf(a.purposeId)}`}
              onClick={() => setAllocations(allocations.filter((x) => x.purposeId !== a.purposeId))}
            >
              Bỏ
            </button>
          </li>
        ))}
        <li>
          <span>Chưa phân loại</span>
          <span>{formatVnd(left)}</span>
        </li>
      </ul>

      <div className="field">
        <label htmlFor="expense-purpose">Mục đích</label>
        <select id="expense-purpose" value={purposeId} onChange={(e) => choosePurpose(e.target.value)}>
          <option value="">Chọn mục đích…</option>
          {choices.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        {purposeError && <p className="error">{purposeError}</p>}
      </div>
      <MoneyInput label="Số tiền mục đích" value={amount} onChange={setAmount} error={rowError} />
      <button type="button" onClick={addRow}>Thêm mục đích</button>

      {!editing && (
        <label className="check">
          <input type="checkbox" checked={lockNow} onChange={(e) => setLockNow(e.target.checked)} />
          Chốt ngay (không sửa hoặc xóa được nữa)
        </label>
      )}
      {saveError && <p className="error">{saveError}</p>}
      <button type="button" className="primary" onClick={save}>Lưu khoản chi</button>
    </div>
  )
}
