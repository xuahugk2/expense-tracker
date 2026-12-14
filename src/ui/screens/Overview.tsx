import { useState } from 'react'
import { computeBalance, totalExpense, totalIncome } from '../../domain/balance'
import { formatVnd } from '../../domain/money'
import { iOwe, owedToMe } from '../../domain/loans'
import { incomeBySource } from '../../domain/overview'
import type { AppState } from '../../domain/types'
import { Bar, StackedBar, colorAt } from '../components/Bars'
import { riseProps } from '../motion'
import History from './History'

/** Merges a base class name with the props from riseProps. */
function cls(base: string, rise: ReturnType<typeof riseProps>) {
  return { className: `${base} ${rise.className}`.trim(), style: rise.style }
}

export default function Overview(props: {
  state: AppState
  reload: () => void | Promise<void>
  onOpenLoans: () => void
}) {
  const { state, reload } = props
  const [showHistory, setShowHistory] = useState(false)
  const rows = incomeBySource(state.incomes, state.sources)
  const biggest = rows[0]?.amount ?? 1
  if (showHistory) return <History state={state} reload={reload} onBack={() => setShowHistory(false)} />
  return (
    <div>
      <h1>Tổng quan</h1>
      <section {...cls('card', riseProps(0))}>
        <p className="muted">Tiền đang có</p>
        <p className="big">{formatVnd(computeBalance(state))}</p>
        <div className="mini-row">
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

      <button {...cls('card loan-summary', riseProps(1))} onClick={props.onOpenLoans}>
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

      <section {...cls('card', riseProps(2))}>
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
      <button {...cls('link-card', riseProps(3))} onClick={() => setShowHistory(true)}>Lịch sử thu chi</button>
    </div>
  )
}
