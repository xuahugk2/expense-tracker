import { computeBalance, computeCashBalance, totalExpense, totalIncome } from '../../domain/balance'
import { formatVnd } from '../../domain/money'
import { iOwe, owedToMe } from '../../domain/loans'
import { incomeBySource } from '../../domain/overview'
import type { AppState } from '../../domain/types'
import { Bar, StackedBar, colorAt } from '../components/Bars'
import { riseClass } from '../motion'

export default function Overview(props: {
  state: AppState
  reload: () => void | Promise<void>
  onOpenLoans: () => void
  onOpenHistory: () => void
  onOpenTransfer?: () => void
}) {
  const { state } = props
  const rows = incomeBySource(state.incomes, state.sources)
  const biggest = rows[0]?.amount ?? 1
  const unconfirmed = state.expenses.filter((expense) => expense.locked !== true)
  const unconfirmedTotal = unconfirmed.reduce((sum, expense) => sum + expense.total, 0)
  const balance = computeBalance(state)
  const cash = computeCashBalance(state)

  return (
    <div className="overview-page">
      <div className="page-heading">
        <div><p className="eyebrow">BỨC TRANH TÀI CHÍNH</p><h1>Tổng quan</h1><p className="page-subtitle">Theo dõi dòng tiền và những thay đổi gần đây.</p></div>
        <button className="button-secondary desktop-action" onClick={props.onOpenTransfer}>↔ Chuyển tiền</button>
      </div>

      <section className="hero-card" {...riseClass('', 0)}>
        <div className="hero-top"><div><span className="hero-label">TỔNG SỐ DƯ</span><span className="hero-hint">Tài khoản và tiền mặt</span></div><span className="hero-icon">₫</span></div>
        <p className="hero-balance">{formatVnd(balance + cash)}</p>
        <div className="hero-breakdown">
          <div><span>Trong tài khoản</span><strong>{formatVnd(balance)}</strong></div>
          <div><span>Tiền mặt</span><strong>{formatVnd(cash)}</strong></div>
        </div>
        <div className="hero-actions"><button onClick={props.onOpenHistory}>Xem lịch sử giao dịch <span>→</span></button><button onClick={props.onOpenTransfer}>Chuyển tiền <span>↗</span></button></div>
      </section>

      <div className="metric-grid" {...riseClass('', 1)}>
        <article className="metric-card income-card"><span className="metric-icon">↙</span><span className="metric-label">Tổng thu</span><strong>{formatVnd(totalIncome(state.incomes))}</strong><small>Tổng các khoản thu đã ghi nhận</small></article>
        <article className="metric-card expense-card"><span className="metric-icon">↗</span><span className="metric-label">Tổng chi</span><strong>{formatVnd(totalExpense(state.expenses))}</strong><small>Tổng các khoản chi đã ghi nhận</small></article>
      </div>

      <button className="pending-card" onClick={props.onOpenHistory}>
        <span className="pending-icon">!</span><span className="pending-copy"><strong>Khoản chi chưa chốt</strong><small>{unconfirmed.length} giao dịch cần kiểm tra</small></span><strong className="pending-amount">{formatVnd(unconfirmedTotal)}</strong><span className="pending-arrow">→</span>
      </button>

      <div className="content-grid">
        <section className="panel">
          <div className="section-heading"><div><h2>Thu theo nguồn</h2><p>Phân bổ các khoản thu đã ghi nhận</p></div></div>
          {rows.length === 0 ? <div className="empty-state">Chưa có khoản thu nào.</div> : <>
            <StackedBar parts={rows.map((r, i) => ({ percent: (r.amount / state.incomes.reduce((s, x) => s + x.amount, 0)) * 100, color: colorAt(i) }))} />
            <ul className="plain-list source-list">
              {rows.map((r, i) => <li key={r.sourceId}><div className="source-head"><span className="swatch" style={{ background: colorAt(i) }} /><span className="grow">{r.name}</span><strong>{formatVnd(r.amount)}</strong><span className="muted">{r.percent}%</span></div><Bar percent={(r.amount / biggest) * 100} color={colorAt(i)} /></li>)}
            </ul>
          </>}
        </section>
        <button className="loan-panel" onClick={props.onOpenLoans}>
          <div className="section-heading"><div><h2>Vay và cho vay</h2><p>Theo dõi các khoản công nợ</p></div><span>→</span></div>
          <div className="loan-panel-row"><span>Người khác nợ bạn</span><strong className="income-text">{formatVnd(owedToMe(state.loans, state.payments))}</strong></div>
          <div className="loan-panel-row"><span>Bạn đang nợ</span><strong className="warning-text">{formatVnd(iOwe(state.loans, state.payments))}</strong></div>
          <span className="loan-panel-foot">Mở sổ vay nợ →</span>
        </button>
      </div>
    </div>
  )
}
