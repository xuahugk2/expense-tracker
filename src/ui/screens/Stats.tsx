import { useState } from 'react'
import { toIsoDate } from '../../domain/dates'
import { formatVnd } from '../../domain/money'
import { riseClass } from '../motion'
import { borrowCostInRange, periodRange, purposeHistory, shiftPeriod, spendByPurpose, transferFeesInRange, type PeriodKind } from '../../domain/stats'
import type { AppState, IsoDate } from '../../domain/types'

const KINDS: { kind: PeriodKind; label: string }[] = [
  { kind: 'day', label: 'Ngày' },
  { kind: 'week', label: 'Tuần' },
  { kind: 'month', label: 'Tháng' },
  { kind: 'quarter', label: 'Quý' },
  { kind: 'year', label: 'Năm' },
]

const dm = (d: IsoDate) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
const dmy = (d: IsoDate) => `${dm(d)}/${d.slice(0, 4)}`

function labelFor(kind: PeriodKind, start: IsoDate, end: IsoDate): string {
  const year = start.slice(0, 4)
  const month = Number(start.slice(5, 7))
  switch (kind) {
    case 'day': return `Ngày ${dmy(start)}`
    case 'week': return `Tuần ${dm(start)} – ${dm(end)}/${end.slice(0, 4)}`
    case 'month': return `Tháng ${month}/${year}`
    case 'quarter': return `Quý ${Math.floor((month - 1) / 3) + 1}/${year}`
    case 'year': return `Năm ${year}`
  }
}

export default function Stats({ state, today }: { state: AppState; today?: IsoDate }) {
  const [kind, setKind] = useState<PeriodKind>('month')
  const [anchor, setAnchor] = useState<IsoDate>(today ?? toIsoDate(new Date()))
  const [openId, setOpenId] = useState<string | null>(null)
  const range = periodRange(kind, anchor)
  const rows = spendByPurpose(state.expenses, range)
  const total = rows.reduce((s, r) => s + r.amount, 0)
  const cost = borrowCostInRange(state.loans, range)
  const transferFees = transferFeesInRange(state.transfers ?? [], range)
  const nameOf = (id: string) => state.purposes.find((p) => p.id === id)?.name ?? 'Không rõ'

  return (
    <div>
      <h1>Thống kê</h1>
      <div {...riseClass('segmented', 0)} role="group" aria-label="Khoảng thời gian">
        {KINDS.map((k) => (
          <button key={k.kind} aria-pressed={kind === k.kind} onClick={() => setKind(k.kind)}>
            {k.label}
          </button>
        ))}
      </div>
      <div {...riseClass('period-nav', 1)}>
        <button aria-label="Kỳ trước" onClick={() => setAnchor(shiftPeriod(kind, anchor, -1))}>‹</button>
        <strong>{labelFor(kind, range.start, range.end)}</strong>
        <button aria-label="Kỳ sau" onClick={() => setAnchor(shiftPeriod(kind, anchor, 1))}>›</button>
      </div>

      <section {...riseClass('card', 2)}>
        <h2>Chi theo mục đích</h2>
        {rows.length === 0 ? (
          <p className="muted">Chưa có khoản chi trong kỳ này.</p>
        ) : (
          <>
            <p className="total-line">
              <span>Tổng chi theo mục đích</span> <strong>{formatVnd(total)}</strong>
            </p>
            <ul className="plain-list source-list">
              {rows.map((r) => (
                <li key={r.purposeId}>
                  <button
                    className="purpose-row"
                    aria-expanded={openId === r.purposeId}
                    onClick={() => setOpenId(openId === r.purposeId ? null : r.purposeId)}
                  >
                    <span className="grow">{nameOf(r.purposeId)}</span>
                    <strong>{formatVnd(r.amount)}</strong>
                  </button>
                  {openId === r.purposeId && (
                    <ul className="history">
                      {purposeHistory(state.expenses, r.purposeId, range).map((h) => (
                        <li key={h.expenseId}>
                          <strong>{formatVnd(h.amount)}</strong>
                          <span className="muted">{dmy(h.date)}{h.time ? ` ${h.time}` : ''}</span>
                          {h.note && <span className="note">{h.note}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <p {...riseClass('total-line card', 3)}>
        <span>Chi phí vay</span> <strong>{formatVnd(cost)}</strong>
      </p>
      <p {...riseClass('total-line card', 4)}>
        <span>Phí rút tiền</span> <strong>{formatVnd(transferFees)}</strong>
      </p>
    </div>
  )
}
