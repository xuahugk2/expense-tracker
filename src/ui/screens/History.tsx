import { useState } from 'react'
import {
  deleteExpense, deleteIncome, deleteTransfer, lockExpense, lockIncome, lockTransfer,
} from '../../data/repo'
import { formatVnd } from '../../domain/money'
import type { AppState, Expense, Income, Transfer } from '../../domain/types'
import AddExpense from '../sheets/AddExpense'
import AddIncome from '../sheets/AddIncome'
import AddTransfer from '../sheets/AddTransfer'
import { riseClass } from '../motion'

type Item = { kind: 'income'; row: Income } | { kind: 'expense'; row: Expense } | { kind: 'transfer'; row: Transfer }
type Filter = 'all' | 'income' | 'expense' | 'transfer' | 'unconfirmed-expense'
type Confirm = { id: string; action: 'delete' | 'lock' }

const dmy = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`

export default function History(props: {
  state: AppState
  reload: () => void | Promise<void>
  onBack: () => void
}) {
  const { state } = props
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const unconfirmedExpenses = state.expenses.filter((expense) => expense.locked !== true)
  const unconfirmedExpenseTotal = unconfirmedExpenses.reduce((sum, expense) => sum + expense.total, 0)

  const items: Item[] = [
    ...state.incomes.map((row): Item => ({ kind: 'income', row })),
    ...state.expenses.map((row): Item => ({ kind: 'expense', row })),
    ...(state.transfers ?? []).map((row): Item => ({ kind: 'transfer', row })),
  ]
    .filter((i) => filter === 'unconfirmed-expense'
      ? i.kind === 'expense' && i.row.locked !== true
      : filter === 'all' || i.kind === filter)
    .sort((a, b) => {
      const ta = a.kind === 'expense' ? (a.row.time ?? '') : ''
      const tb = b.kind === 'expense' ? (b.row.time ?? '') : ''
      return b.row.date.localeCompare(a.row.date) || tb.localeCompare(ta) || a.row.id.localeCompare(b.row.id)
    })

  const purposeName = (id: string) => state.purposes.find((p) => p.id === id)?.name ?? 'Không rõ'
  const sourceName = (id: string) => state.sources.find((s) => s.id === id)?.name ?? 'Không rõ'

  const run = async (item: Item, action: 'delete' | 'lock') => {
    const id = item.row.id
    const failure =
      action === 'delete'
      ? await (item.kind === 'income' ? deleteIncome(id) : item.kind === 'expense' ? deleteExpense(id) : deleteTransfer(id))
      : await (item.kind === 'income' ? lockIncome(id) : item.kind === 'expense' ? lockExpense(id) : lockTransfer(id))
    setErrors((e) => ({ ...e, [id]: failure ?? '' }))
    setConfirm(null)
    await props.reload()
  }

  const finishEdit = async () => {
    setEditing(null)
    await props.reload()
  }

  return (
    <div>
      <button className="link" onClick={props.onBack}>Quay lại</button>
      <h1>Lịch sử thu chi</h1>
      <section className="card totals" aria-label="Tổng chi chưa chốt">
        <p className="muted">Tổng tiền chi chưa chốt</p>
        <p className="big">{formatVnd(unconfirmedExpenseTotal)}</p>
        <p className="muted">{unconfirmedExpenses.length} khoản chi chưa chốt</p>
      </section>

      <div className="segmented history-filters" role="group" aria-label="Loại khoản">
        {([['all', 'Tất cả'], ['income', 'Thu'], ['expense', 'Chi'], ['transfer', 'Rút/Gửi'], ['unconfirmed-expense', 'Chi chưa chốt']] as const).map(([value, label]) => (
          <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="muted">{filter === 'unconfirmed-expense' ? 'Không có khoản chi chưa chốt nào.' : 'Chưa có khoản thu chi nào.'}</p>
      ) : (
        <ul className="plain-list tx-list">
          {items.map((item, index) => {
            const { row } = item
            const locked = row.locked === true
            if (editing === row.id) {
              return (
                <li key={row.id}>
                  {item.kind === 'expense' ? (
                    <AddExpense state={state} editing={item.row} onDone={finishEdit} />
                  ) : (
                    item.kind === 'income'
                      ? <AddIncome state={state} editing={item.row} onDone={finishEdit} />
                      : <AddTransfer editing={item.row} onDone={finishEdit} />
                  )}
                  <button onClick={() => setEditing(null)}>Hủy</button>
                </li>
              )
            }
            const when =
              item.kind === 'expense' && item.row.time ? `${dmy(row.date)} ${item.row.time}` : dmy(row.date)
            const label = item.kind === 'income' ? 'Thu' : item.kind === 'expense' ? 'Chi' : item.row.direction === 'withdraw' ? 'Rút' : 'Gửi'
            const amount = item.kind === 'income' ? item.row.amount : item.kind === 'expense' ? item.row.total : item.row.amount
            return (
              <li key={row.id} {...riseClass('', index)}>
                <div className="source-head">
                  <span className="tag">{label}</span>
                  <strong className="grow">{formatVnd(amount)}</strong>
                  {locked && <span className="lock">Đã chốt</span>}
                </div>
                <p className="muted">{when}</p>
                <p>
                  {item.kind === 'income'
                    ? <>{item.row.receivedIn === 'cash' && <span className="tag">Tiền mặt</span>} {sourceName(item.row.sourceId)}</>
                    : item.kind === 'expense'
                      ? <>{item.row.paidFrom === 'cash' && <span className="tag">Tiền mặt</span>} {item.row.allocations.map((a) => `${purposeName(a.purposeId)} ${formatVnd(a.amount)}`).join(' · ')}</>
                      : <>{item.row.direction === 'withdraw' ? 'Tài khoản → Tiền mặt' : 'Tiền mặt → Tài khoản'}{item.row.direction === 'withdraw' && item.row.fee > 0 ? ` · Phí ${formatVnd(item.row.fee)}` : ''}</>}
                </p>
                {row.note && <p className="note">{row.note}</p>}
                {errors[row.id] && <p className="error">{errors[row.id]}</p>}
                {!locked && (
                  <div className="tx-actions">
                    {confirm?.id === row.id ? (
                      <>
                        {confirm.action === 'lock' && <p>Chốt rồi sẽ không sửa hoặc xóa được nữa.</p>}
                        <button onClick={() => run(item, confirm.action)}>
                          {confirm.action === 'delete' ? 'Xác nhận xóa' : 'Xác nhận chốt'}
                        </button>
                        <button onClick={() => setConfirm(null)}>Hủy</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => { setEditing(row.id); setErrors((e) => ({ ...e, [row.id]: '' })) }}>Sửa</button>
                        <button className="danger" onClick={() => setConfirm({ id: row.id, action: 'delete' })}>Xóa</button>
                        <button onClick={() => setConfirm({ id: row.id, action: 'lock' })}>Chốt</button>
                      </>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
