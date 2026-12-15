import { useState } from 'react'
import { deleteExpense, deleteIncome, lockExpense, lockIncome } from '../../data/repo'
import { formatVnd } from '../../domain/money'
import type { AppState, Expense, Income } from '../../domain/types'
import AddExpense from '../sheets/AddExpense'
import AddIncome from '../sheets/AddIncome'
import { riseClass } from '../motion'

type Item = { kind: 'income'; row: Income } | { kind: 'expense'; row: Expense }
type Filter = 'all' | 'income' | 'expense'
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

  const items: Item[] = [
    ...state.incomes.map((row): Item => ({ kind: 'income', row })),
    ...state.expenses.map((row): Item => ({ kind: 'expense', row })),
  ]
    .filter((i) => filter === 'all' || i.kind === filter)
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
        ? await (item.kind === 'income' ? deleteIncome(id) : deleteExpense(id))
        : await (item.kind === 'income' ? lockIncome(id) : lockExpense(id))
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
      <div className="segmented" role="group" aria-label="Loại khoản">
        {([['all', 'Tất cả'], ['income', 'Thu'], ['expense', 'Chi']] as const).map(([value, label]) => (
          <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="muted">Chưa có khoản thu chi nào.</p>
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
                    <AddIncome state={state} editing={item.row} onDone={finishEdit} />
                  )}
                  <button onClick={() => setEditing(null)}>Hủy</button>
                </li>
              )
            }
            const when =
              item.kind === 'expense' && item.row.time ? `${dmy(row.date)} ${item.row.time}` : dmy(row.date)
            return (
              <li key={row.id} {...riseClass('', index)}>
                <div className="source-head">
                  <span className="tag">{item.kind === 'income' ? 'Thu' : 'Chi'}</span>
                  <strong className="grow">{formatVnd(item.kind === 'income' ? item.row.amount : item.row.total)}</strong>
                  {locked && <span className="lock">Đã chốt</span>}
                </div>
                <p className="muted">{when}</p>
                <p>
                  {item.kind === 'income'
                    ? sourceName(item.row.sourceId)
                    : item.row.allocations.map((a) => `${purposeName(a.purposeId)} ${formatVnd(a.amount)}`).join(' · ')}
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
                        <button onClick={() => setConfirm({ id: row.id, action: 'delete' })}>Xóa</button>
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
