import { useState } from 'react'
import { addPayment, updatePayment } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { validatePayment } from '../../domain/loans'
import { parseVnd } from '../../domain/money'
import type { Loan, Payment } from '../../domain/types'
import MoneyInput from '../components/MoneyInput'

export default function AddPayment(props: {
  loan: Loan
  payments: Payment[]
  editing?: Payment
  onDone: () => void | Promise<void>
  onCancel: () => void
}) {
  const { editing } = props
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [date, setDate] = useState(editing?.date ?? toIsoDate(new Date()))
  const [error, setError] = useState('')

  const save = async () => {
    const value = parseVnd(amount)
    if (value === null) {
      setError('Nhập một số tiền hợp lệ, ví dụ 500.000.')
      return
    }
    const problem = validatePayment(props.loan, props.payments, value, editing?.id)
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    if (editing) await updatePayment({ ...editing, amount: value, date })
    else await addPayment({ loanId: props.loan.id, amount: value, date })
    await props.onDone()
  }

  return (
    <div className="sheet-form">
      <MoneyInput label="Số tiền trả" value={amount} onChange={setAmount} error={error} />
      <div className="field">
        <label htmlFor="payment-date">Ngày trả</label>
        <input id="payment-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="button-row">
        <button type="button" className="primary" onClick={save}>Lưu lần trả</button>
        <button type="button" onClick={props.onCancel}>Hủy</button>
      </div>
    </div>
  )
}
