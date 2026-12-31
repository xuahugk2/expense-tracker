import type { ReactNode } from 'react'
import { TABS, type TabId } from '../tabs'

const ICONS: Record<TabId, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="5" rx="2" /><rect x="14" y="12" width="7" height="9" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /></>,
  history: <><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  stats: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-6" /></>,
  loans: <><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M10.19 5.24 L10.56 2.91 L13.44 2.91 L13.81 5.24 L15.5 5.94 L17.41 4.56 L19.44 6.59 L18.06 8.5 L18.76 10.19 L21.09 10.56 L21.09 13.44 L18.76 13.81 L18.06 15.5 L19.44 17.41 L17.41 19.44 L15.5 18.06 L13.81 18.76 L13.44 21.09 L10.56 21.09 L10.19 18.76 L8.5 18.06 L6.59 19.44 L4.56 17.41 L5.94 15.5 L5.24 13.81 L2.91 13.44 L2.91 10.56 L5.24 10.19 L5.94 8.5 L4.56 6.59 L6.59 4.56 L8.5 5.94Z" /></>,
}

export function TabIcon({ id }: { id: TabId }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>
}

function TabButton(props: { id: TabId; label: string; active: boolean; onSelect: (id: TabId) => void }) {
  return (
    <button className={`tab tab-${props.id}`} aria-label={props.label} aria-current={props.active ? 'page' : undefined} onClick={() => props.onSelect(props.id)}>
      <TabIcon id={props.id} />
      <span>{props.label}</span>
    </button>
  )
}

export default function TabBar(props: { tab: TabId; onSelect: (id: TabId) => void; onAdd: () => void }) {
  const render = (t: { id: TabId; label: string }) => <TabButton key={t.id} id={t.id} label={t.label} active={props.tab === t.id} onSelect={props.onSelect} />
  return (
    <nav className="tabbar" aria-label="Điều hướng chính">
      {TABS.slice(0, 2).map(render)}
      <button className="fab" aria-label="Thêm khoản thu hoặc chi" onClick={props.onAdd}><span>+</span><small>Thêm</small></button>
      {TABS.slice(2).map(render)}
    </nav>
  )
}
