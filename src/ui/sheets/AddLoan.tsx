import { useState } from 'react'
import { addLoan } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { validateLoan } from '../../domain/loans'
import { parseVnd } from '../../domain/money'
import MoneyInput from '../components/MoneyInput'

export default function AddLoan(props: {
  direction: 'lend' | 'borrow'
  onDone: () => void | Promise<void>
  onCancel: () => void
}) {
  const lend = props.direction === 'lend'
  const [person, setPerson] = useState('')
  const [principal, setPrincipal] = useState('')
  const [repayable, setRepayable] = useState('')
  const [date, setDate] = useState(toIsoDate(new Date()))
  const [errors, setErrors] = useState<{ person?: string; principal?: string; repayable?: string }>({})

  const save = async () => {
    const next: typeof errors = {}
    if (!person.trim()) next.person = 'Nhập tên người liên quan.'
    const p = parseVnd(principal)
    if (p === null) next.principal = 'Nhập một số tiền hợp lệ, ví dụ 3.000.000.'
    let r: number | null = p
    if (repayable.trim()) {
      r = parseVnd(repayable)
      if (r === null) next.repayable = 'Nhập một số tiền hợp lệ, ví dụ 3.300.000.'
    }
    if (p !== null && r !== null) {
      const problem = validateLoan(p, r)
      if (problem) next.repayable = problem
    }
    setErrors(next)
    if (Object.keys(next).length > 0 || p === null || r === null) return
    await addLoan({ direction: props.direction, person: person.trim(), principal: p, repayable: r, date })
    await props.onDone()
  }

  return (
    <section className="card sheet-form">
      <h2>{lend ? 'Cho vay mới' : 'Đi vay mới'}</h2>
      <div className="field">
        <label htmlFor="loan-person">Người liên quan</label>
        <input id="loan-person" value={person} onChange={(e) => setPerson(e.target.value)} />
        {errors.person && <p className="error">{errors.person}</p>}
      </div>
      <MoneyInput label={lend ? 'Số tiền cho vay' : 'Số tiền vay'} value={principal} onChange={setPrincipal} error={errors.principal} />
      <MoneyInput
        label={lend ? 'Số tiền sẽ nhận lại' : 'Số tiền phải trả'}
        value={repayable}
        onChange={setRepayable}
        error={errors.repayable}
      />
      <div className="field">
        <label htmlFor="loan-date">Ngày</label>
        <input id="loan-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="button-row">
        <button type="button" className="primary" onClick={save}>{lend ? 'Lưu khoản cho vay' : 'Lưu khoản vay'}</button>
        <button type="button" onClick={props.onCancel}>Hủy</button>
      </div>
    </section>
  )
}
