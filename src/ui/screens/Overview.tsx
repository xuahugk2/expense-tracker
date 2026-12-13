import { useState } from 'react'
import { computeBalance, totalExpense, totalIncome } from '../../domain/balance'
import { formatVnd } from '../../domain/money'
import { incomeBySource } from '../../domain/overview'
import type { AppState } from '../../domain/types'
import { Bar, StackedBar, colorAt } from '../components/Bars'
import History from './History'

export default function Overview({ state, reload }: { state: AppState; reload: () => void | Promise<void> }) {
  const [showHistory, setShowHistory] = useState(false)
  const rows = incomeBySource(state.incomes, state.sources)
  const biggest = rows[0]?.amount ?? 1
  if (showHistory) return <History state={state} reload={reload} onBack={() => setShowHistory(false)} />
  return (
    <div>
      <h1>Tổng quan</h1>
      <section className="card">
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

      <section className="card">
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
      <button className="link-card" onClick={() => setShowHistory(true)}>Lịch sử thu chi</button>
    </div>
  )
}
