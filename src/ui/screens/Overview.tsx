import { useState } from 'react'
import { computeBalance, computeCashBalance, totalExpense, totalIncome } from '../../domain/balance'
import { formatVnd } from '../../domain/money'
import { iOwe, owedToMe } from '../../domain/loans'
import { incomeBySource } from '../../domain/overview'
import type { AppState } from '../../domain/types'
import { Bar, StackedBar, colorAt } from '../components/Bars'
import { riseClass } from '../motion'
import History from './History'

export default function Overview(props: {
  state: AppState
  reload: () => void | Promise<void>
  onOpenLoans: () => void
  onOpenTransfer?: () => void
}) {
  const { state, reload } = props
  const [showHistory, setShowHistory] = useState(false)
  const rows = incomeBySource(state.incomes, state.sources)
  const biggest = rows[0]?.amount ?? 1
  if (showHistory) return <History state={state} reload={reload} onBack={() => setShowHistory(false)} />
  return (
    <div>
      <h1>Tổng quan</h1>
      <section {...riseClass('card', 0)}>
        <p className="muted">Tiền đang có</p>
        <p className="big">{formatVnd(computeBalance(state))}</p>
        <div className="balance-grid">
          <div className="mini">
            <p className="muted">Tiền mặt</p>
            <p>{formatVnd(computeCashBalance(state))}</p>
          </div>
          <div className="mini">
            <p className="muted">Tổng cộng</p>
            <p>{formatVnd(computeBalance(state) + computeCashBalance(state))}</p>
          </div>
          <div className="mini">
            <p className="muted">Tổng thu</p>
            <p>{formatVnd(totalIncome(state.incomes))}</p>
          </div>
          <div className="mini">
            <p className="muted">Tổng chi</p>
            <p>{formatVnd(totalExpense(state.expenses))}</p>
          </div>
        </div>
      </section>
      <button className="link-card" onClick={props.onOpenTransfer}>Chuyển tiền</button>

      <button {...riseClass('card loan-summary', 1)} onClick={props.onOpenLoans}>
        <span className="loan-title">Vay nợ</span>{' '}
        <span className="loan-cells">
          <span className="mini success">
            <span className="muted">Đang cho vay</span>
            <span className="amount">{formatVnd(owedToMe(state.loans, state.payments))}</span>
          </span>{' '}
          <span className="mini warning">
            <span className="muted">Đang nợ</span>
            <span className="amount">{formatVnd(iOwe(state.loans, state.payments))}</span>
          </span>
        </span>
      </button>

      <section {...riseClass('card', 2)}>
        <h2>Thu theo nguồn</h2>
        {rows.length === 0 ? (
          <p className="muted">Chưa có khoản thu nào.</p>
        ) : (
          <>
            <StackedBar parts={rows.map((r, i) => ({ percent: (r.amount / state.incomes.reduce((s, x) => s + x.amount, 0)) * 100, color: colorAt(i) }))} />
            <ul className="plain-list source-list">
              {rows.map((r, i) => (
                <li key={r.sourceId}>
                  <div className="source-head">
                    <span className="swatch" style={{ background: colorAt(i) }} />
                    <span className="grow">{r.name}</span>
                    <strong>{formatVnd(r.amount)}</strong>
                    <span className="muted">{r.percent}%</span>
                  </div>
                  <Bar percent={(r.amount / biggest) * 100} color={colorAt(i)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <button {...riseClass('link-card', 3)} onClick={() => setShowHistory(true)}>Lịch sử thu chi</button>
    </div>
  )
}
