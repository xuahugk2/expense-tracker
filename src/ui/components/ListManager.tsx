import { useId, useState } from 'react'
import { riseClass } from '../motion'

interface Item { id: string; name: string; hidden: boolean }

export default function ListManager(props: {
  title: string
  newLabel: string
  addLabel: string
  items: Item[]
  onAdd: (name: string) => Promise<void>
  onRename: (id: string, name: string) => Promise<void>
  onHide: (id: string) => Promise<void>
  riseIndex?: number
}) {
  const inputId = useId()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const active = props.items.filter((i) => !i.hidden)

  const check = (value: string, ignoreId?: string): string => {
    const v = value.trim()
    if (!v) return 'Nhập tên.'
    if (active.some((i) => i.id !== ignoreId && i.name.toLowerCase() === v.toLowerCase())) return 'Tên này đã có.'
    return ''
  }

  const add = async () => {
    const e = check(name)
    setError(e)
    if (e) return
    await props.onAdd(name.trim())
    setName('')
  }

  const saveRename = async (id: string) => {
    const e = check(draft, id)
    setError(e)
    if (e) return
    await props.onRename(id, draft.trim())
    setEditing(null)
  }

  return (
    <section {...riseClass('card', props.riseIndex ?? Number.MAX_SAFE_INTEGER)}>
      <h2>{props.title}</h2>
      <ul className="plain-list">
        {active.map((i) => (
          <li key={i.id}>
            {editing === i.id ? (
              <>
                <input aria-label={`Tên mới của ${i.name}`} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button onClick={() => saveRename(i.id)}>Lưu tên</button>
              </>
            ) : (
              <>
                <span>{i.name}</span>
                <button aria-label={`Sửa tên ${i.name}`} onClick={() => { setEditing(i.id); setDraft(i.name); setError('') }}>Sửa</button>
                <button aria-label={`Ẩn ${i.name}`} onClick={() => props.onHide(i.id)}>Ẩn</button>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="field">
        <label htmlFor={inputId}>{props.newLabel}</label>
        <input id={inputId} value={name} onChange={(e) => setName(e.target.value)} />
        {error && <p className="error">{error}</p>}
      </div>
      <button onClick={add}>{props.addLabel}</button>
    </section>
  )
}
