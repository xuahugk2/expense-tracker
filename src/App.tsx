import { useState } from 'react'

export type TabId = 'overview' | 'stats' | 'loans' | 'settings'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'stats', label: 'Thống kê' },
  { id: 'loans', label: 'Vay nợ' },
  { id: 'settings', label: 'Cài đặt' },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const current = TABS.find((t) => t.id === tab)!
  return (
    <div className="app">
      <main className="screen">
        <h1>{current.label}</h1>
      </main>
      <nav className="tabbar" aria-label="Điều hướng chính">
        {TABS.slice(0, 2).map((t) => (
          <TabButton key={t.id} tab={t} active={tab === t.id} onSelect={setTab} />
        ))}
        <button className="fab" aria-label="Thêm khoản thu hoặc chi">+</button>
        {TABS.slice(2).map((t) => (
          <TabButton key={t.id} tab={t} active={tab === t.id} onSelect={setTab} />
        ))}
      </nav>
    </div>
  )
}

function TabButton(props: {
  tab: { id: TabId; label: string }
  active: boolean
  onSelect: (id: TabId) => void
}) {
  return (
    <button
      className={props.active ? 'tab active' : 'tab'}
      aria-current={props.active ? 'page' : undefined}
      onClick={() => props.onSelect(props.tab.id)}
    >
      {props.tab.label}
    </button>
  )
}
