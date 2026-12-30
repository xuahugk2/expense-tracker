import { useState } from 'react'
import { deleteLoan, deletePayment } from '../../data/repo'
import { iOwe, outstanding, owedToMe, splitLoans } from '../../domain/loans'
import { formatVnd } from '../../domain/money'
import type { AppState, Loan, Payment } from '../../domain/types'
import { Bar } from '../components/Bars'
import { riseClass } from '../motion'
import AddLoan from '../sheets/AddLoan'
import AddPayment from '../sheets/AddPayment'

const fmtDate = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`

type PayForm = { loanId: string; editing?: Payment }

export default function Loans({ state, reload }: { state: AppState; reload: () => void | Promise<void> }) {
  const [newLoan, setNewLoan] = useState<null | 'lend' | 'borrow'>(null)
  const [payForm, setPayForm] = useState<PayForm | null>(null)
  const [loanError, setLoanError] = useState<{ id: string; message: string } | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const { active, settled } = splitLoans(state.loans, state.payments)
  const paymentsOf = (loan: Loan) => state.payments.filter((p) => p.loanId === loan.id)

  const renderCard = (loan: Loan, readOnly: boolean, index = Number.MAX_SAFE_INTEGER) => {
    const pays = paymentsOf(loan)
    const left = outstanding(loan, state.payments)
    const paidPercent = loan.repayable > 0 ? ((loan.repayable - left) / loan.repayable) * 100 : 100
    return (
      <article key={loan.id} {...riseClass('card loan-card', index)}>
        <div className="source-head">
          <strong className="grow">{loan.person}</strong>
          <span>còn {formatVnd(left)}</span>
        </div>
        <p className="muted">
          Số tiền vay {formatVnd(loan.principal)} · Số tiền phải trả {formatVnd(loan.repayable)} · Ngày vay {fmtDate(loan.date)}
        </p>
        <Bar percent={paidPercent} color={loan.direction === 'lend' ? 'var(--success)' : 'var(--warning)'} />
        {pays.length > 0 && (
          <ul className="plain-list">
            {pays.map((p) => (
              <li key={p.id}>
                <span>{fmtDate(p.date)}</span>
                <strong>{formatVnd(p.amount)}</strong>
                {!readOnly && (
                  <>
                    <button aria-label="Sửa lần trả" onClick={() => setPayForm({ loanId: loan.id, editing: p })}>Sửa</button>
                    <button className="danger" aria-label="Xóa lần trả" onClick={async () => { await deletePayment(p.id); await reload() }}>Xóa</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {!readOnly && payForm?.loanId === loan.id && (
          <AddPayment
            key={payForm.editing?.id ?? 'new'}
            loan={loan}
            payments={state.payments}
            editing={payForm.editing}
            onCancel={() => setPayForm(null)}
            onDone={async () => { setPayForm(null); await reload() }}
          />
        )}
        {!readOnly && (
          <div className="button-row">
            <button onClick={() => setPayForm({ loanId: loan.id })}>Ghi lần trả</button>
            <button
              className="danger"
              onClick={async () => {
                const message = await deleteLoan(loan.id)
                setLoanError(message ? { id: loan.id, message } : null)
                if (!message) await reload()
              }}
            >
              Xóa khoản
            </button>
          </div>
        )}
        {loanError?.id === loan.id && <p className="error">{loanError.message}</p>}
      </article>
    )
  }

  let order = 1
  const section = (title: string, loans: Loan[]) => (
    <section>
      <h2>{title}</h2>
      {loans.length === 0 ? <p className="muted">Chưa có khoản nào.</p> : loans.map((l) => renderCard(l, false, order++))}
    </section>
  )

  return (
    <div>
      <h1>Vay nợ</h1>
      <div {...riseClass('mini-row totals', 0)}>
        <div className="mini success">
          <p className="muted">Người khác nợ bạn</p>
          <p>{formatVnd(owedToMe(state.loans, state.payments))}</p>
        </div>
        <div className="mini warning">
          <p className="muted">Bạn đang nợ</p>
          <p>{formatVnd(iOwe(state.loans, state.payments))}</p>
        </div>
      </div>

      {newLoan && (
        <AddLoan
          key={newLoan}
          direction={newLoan}
          onCancel={() => setNewLoan(null)}
          onDone={async () => { setNewLoan(null); await reload() }}
        />
      )}

      {section('Cho vay', active.filter((l) => l.direction === 'lend'))}
      {section('Đi vay', active.filter((l) => l.direction === 'borrow'))}

      <div className="actions">
        <button onClick={() => setNewLoan('lend')}>Cho vay mới</button>
        <button onClick={() => setNewLoan('borrow')}>Đi vay mới</button>
      </div>

      {settled.length > 0 && (
        <section>
          <button onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}>
            Lịch sử ({settled.length})
          </button>
          {showHistory && settled.map((l) => renderCard(l, true))}
        </section>
      )}
    </div>
  )
}
