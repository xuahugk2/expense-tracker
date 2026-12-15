import type { ReactNode } from 'react'
import { TABS, type TabId } from '../tabs'

const ICONS: Record<TabId, ReactNode> = {
  overview: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  stats: <path d="M5 20V10M12 20V4M19 20v-7" />,
  loans: <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </>
  ),
}

function TabButton(props: { id: TabId; label: string; active: boolean; onSelect: (id: TabId) => void }) {
  return (
    <button
      className="tab"
      aria-label={props.label}
      aria-current={props.active ? 'page' : undefined}
      onClick={() => props.onSelect(props.id)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[props.id]}</svg>
    </button>
  )
}

export default function TabBar(props: { tab: TabId; onSelect: (id: TabId) => void; onAdd: () => void }) {
  const render = (t: { id: TabId; label: string }) => (
    <TabButton key={t.id} id={t.id} label={t.label} active={props.tab === t.id} onSelect={props.onSelect} />
  )
  return (
    <nav className="tabbar" aria-label="Điều hướng chính">
      {TABS.slice(0, 2).map(render)}
      <button className="fab" aria-label="Thêm khoản thu hoặc chi" onClick={props.onAdd}>+</button>
      {TABS.slice(2).map(render)}
    </nav>
  )
}
