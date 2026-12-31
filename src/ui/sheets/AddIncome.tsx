import { useState } from 'react'
import { addIncome, updateIncome } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { parseVnd } from '../../domain/money'
import type { AppState, Income } from '../../domain/types'
import MoneyInput from '../components/MoneyInput'

export default function AddIncome(props: {
  state: AppState
  onDone: () => void | Promise<void>
  editing?: Income
}) {
  const { editing } = props
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [date, setDate] = useState(editing?.date ?? toIsoDate(new Date()))
  const [sourceId, setSourceId] = useState(editing?.sourceId ?? '')
  const [note, setNote] = useState(editing?.note ?? '')
  const [receivedIn, setReceivedIn] = useState<'account' | 'cash'>(editing?.receivedIn ?? 'account')
  const [lockNow, setLockNow] = useState(false)
  const [amountError, setAmountError] = useState('')
  const [sourceError, setSourceError] = useState('')
  const choices = props.state.sources.filter((s) => !s.hidden || s.id === editing?.sourceId)

  const save = async () => {
    const value = parseVnd(amount)
    setAmountError(value === null ? 'Nhập một số tiền hợp lệ, ví dụ 5.000.000.' : '')
    setSourceError(sourceId ? '' : 'Chọn nguồn thu.')
    if (value === null || !sourceId) return
    if (editing) {
      const failure = await updateIncome({ ...editing, date, amount: value, sourceId, note, receivedIn })
      if (failure) {
        setAmountError(failure)
        return
      }
    } else {
      await addIncome({ date, amount: value, sourceId, note, receivedIn, locked: lockNow })
    }
    await props.onDone()
  }

  return (
    <div className="sheet-form">
      <h2>{editing ? 'Sửa khoản thu' : 'Thêm khoản thu'}</h2>
      <MoneyInput label="Số tiền thu" value={amount} onChange={setAmount} error={amountError} />
      <div className="field">
        <label htmlFor="income-received-in">Cộng vào</label>
        <select id="income-received-in" value={receivedIn} onChange={(e) => setReceivedIn(e.target.value === 'cash' ? 'cash' : 'account')}>
          <option value="account">Tiền đang có</option>
          <option value="cash">Tiền mặt</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="income-date">Ngày</label>
        <input id="income-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="income-source">Nguồn thu</label>
        <select id="income-source" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
          <option value="">Chọn nguồn thu…</option>
          {choices.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        {sourceError && <p className="error">{sourceError}</p>}
      </div>
      <div className="field">
        <label htmlFor="income-note">Ghi chú</label>
        <input id="income-note" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {!editing && (
        <label className="check">
          <input type="checkbox" checked={lockNow} onChange={(e) => setLockNow(e.target.checked)} />
          Chốt ngay (không sửa hoặc xóa được nữa)
        </label>
      )}
      <button type="button" className="primary" onClick={save}>Lưu khoản thu</button>
    </div>
  )
}
