import { useState } from 'react'
import { addIncome } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { parseVnd } from '../../domain/money'
import type { AppState } from '../../domain/types'
import MoneyInput from '../components/MoneyInput'

export default function AddIncome(props: { state: AppState; onDone: () => void | Promise<void> }) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(toIsoDate(new Date()))
  const [sourceId, setSourceId] = useState('')
  const [note, setNote] = useState('')
  const [amountError, setAmountError] = useState('')
  const [sourceError, setSourceError] = useState('')
  const choices = props.state.sources.filter((s) => !s.hidden)

  const save = async () => {
    const value = parseVnd(amount)
    setAmountError(value === null ? 'Nhập một số tiền hợp lệ, ví dụ 5.000.000.' : '')
    setSourceError(sourceId ? '' : 'Chọn nguồn thu.')
    if (value === null || !sourceId) return
    await addIncome({ date, amount: value, sourceId, note })
    await props.onDone()
  }

  return (
    <div className="sheet-form">
      <h2>Thêm khoản thu</h2>
      <MoneyInput label="Số tiền thu" value={amount} onChange={setAmount} error={amountError} />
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
      <button type="button" className="primary" onClick={save}>Lưu khoản thu</button>
    </div>
  )
}
