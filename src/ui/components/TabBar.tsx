import type { ReactNode } from 'react'
import { TABS, type TabId } from '../tabs'

const ICONS: Record<TabId, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="5" rx="2" /><rect x="14" y="12" width="7" height="9" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /></>,
  history: <><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  stats: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-6" /></>,
  loans: <><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.8 1.8-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2.56v-.1a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.8-1.8.06-.06A1.7 1.7 0 0 0 8.1 15a1.7 1.7 0 0 0-1.56-1.03H6v-2.56h.1a1.7 1.7 0 0 0 1.56-1.03 1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.8-1.8.06.06A1.7 1.7 0 0 0 11 7.04 1.7 1.7 0 0 0 12.03 5.5V5h2.56v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.8 1.8-.06.06A1.7 1.7 0 0 0 19 10a1.7 1.7 0 0 0 1.56 1.03h.1v2.56h-.1A1.7 1.7 0 0 0 19 15Z" /></>,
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
