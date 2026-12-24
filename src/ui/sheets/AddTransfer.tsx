import { useState } from 'react'
import { addTransfer, updateTransfer } from '../../data/repo'
import { toIsoDate } from '../../domain/dates'
import { formatVnd, parseVnd } from '../../domain/money'
import type { Transfer } from '../../domain/types'
import MoneyInput from '../components/MoneyInput'

const plain = (n: number) => formatVnd(n).replace('₫', '')

export default function AddTransfer(props: { onDone: () => void | Promise<void>; editing?: Transfer }) {
  const { editing } = props
  const [direction, setDirection] = useState<'withdraw' | 'deposit'>(editing?.direction ?? 'withdraw')
  const [amount, setAmount] = useState(editing ? plain(editing.amount) : '')
  const [fee, setFee] = useState(editing ? plain(editing.fee) : '0')
  const [date, setDate] = useState(editing?.date ?? toIsoDate(new Date()))
  const [note, setNote] = useState(editing?.note ?? '')
  const [lockNow, setLockNow] = useState(false)
  const [amountError, setAmountError] = useState('')
  const [feeError, setFeeError] = useState('')

  const save = async () => {
    setAmountError('')
    setFeeError('')
    const amountValue = parseVnd(amount)
    if (amountValue === null) {
      setAmountError('Nhập số tiền lớn hơn 0.')
      return
    }
    const feeValue = fee.trim() === '' || fee.trim() === '0' ? 0 : parseVnd(fee)
    if (feeValue === null) {
      setFeeError('Phí rút phải là số tiền từ 0₫ trở lên.')
      return
    }
    const payload = {
      direction, amount: amountValue, fee: direction === 'withdraw' ? feeValue : 0, date, note,
    }
    if (editing) {
      const failure = await updateTransfer({ ...payload, id: editing.id })
      if (failure) {
        setAmountError(failure)
        return
      }
    } else {
      try {
        await addTransfer({ ...payload, locked: lockNow })
      } catch (e) {
        setAmountError(e instanceof Error ? e.message : 'Không lưu được lần chuyển.')
        return
      }
    }
    await props.onDone()
  }

  return (
    <div className="sheet-form">
      <h2>{editing ? 'Sửa lần chuyển' : 'Chuyển tiền'}</h2>
      <div className="field">
        <label htmlFor="transfer-direction">Chiều chuyển</label>
        <select id="transfer-direction" value={direction} onChange={(e) => setDirection(e.target.value === 'deposit' ? 'deposit' : 'withdraw')}>
          <option value="withdraw">Rút (tài khoản → tiền mặt)</option>
          <option value="deposit">Gửi (tiền mặt → tài khoản)</option>
        </select>
      </div>
      <MoneyInput label="Số tiền" value={amount} onChange={setAmount} error={amountError} />
      {direction === 'withdraw' && <MoneyInput label="Phí rút" value={fee} onChange={setFee} error={feeError} />}
      <div className="field">
        <label htmlFor="transfer-date">Ngày</label>
        <input id="transfer-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="transfer-note">Ghi chú</label>
        <input id="transfer-note" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {!editing && (
        <label className="check">
          <input type="checkbox" checked={lockNow} onChange={(e) => setLockNow(e.target.checked)} />
          Chốt ngay
        </label>
      )}
      <button type="button" className="primary" onClick={save}>{editing ? 'Lưu lần chuyển' : 'Lưu lần chuyển'}</button>
    </div>
  )
}
