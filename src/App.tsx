import { useCallback, useEffect, useState } from 'react'
import { requestPersistence } from './data/backup'
import { loadState } from './data/repo'
import type { AppState } from './domain/types'
import Loans from './ui/screens/Loans'
import Overview from './ui/screens/Overview'
import Settings from './ui/screens/Settings'
import Stats from './ui/screens/Stats'
import AddExpense from './ui/sheets/AddExpense'
import AddIncome from './ui/sheets/AddIncome'

export type TabId = 'overview' | 'stats' | 'loans' | 'settings'

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'stats', label: 'Thống kê' },
  { id: 'loans', label: 'Vay nợ' },
  { id: 'settings', label: 'Cài đặt' },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const [state, setState] = useState<AppState | null>(null)
  const [sheet, setSheet] = useState<null | 'choose' | 'expense' | 'income'>(null)

  const reload = useCallback(async () => {
    setState(await loadState())
  }, [])

  const finishSheet = async () => {
    await reload()
    setSheet(null)
  }

  useEffect(() => {
    reload()
    requestPersistence()
  }, [reload])
  return (
    <div className="app">
      <main className="screen">
        {state && tab === 'loans' && <Loans state={state} reload={reload} />}
        {state && tab === 'overview' && <Overview state={state} reload={reload} />}
        {state && tab === 'stats' && <Stats state={state} />}
        {state && tab === 'settings' && <Settings state={state} reload={reload} />}
      </main>
      <nav className="tabbar" aria-label="Điều hướng chính">
        {TABS.slice(0, 2).map((t) => (
          <TabButton key={t.id} tab={t} active={tab === t.id} onSelect={setTab} />
        ))}
        <button className="fab" aria-label="Thêm khoản thu hoặc chi" onClick={() => setSheet('choose')}>+</button>
        {TABS.slice(2).map((t) => (
          <TabButton key={t.id} tab={t} active={tab === t.id} onSelect={setTab} />
        ))}
      </nav>
      {sheet && (
        <div className="sheet-backdrop">
          <div className="sheet" role="dialog" aria-label="Thêm khoản">
            {sheet === 'choose' && (
              <>
                <button className="primary" onClick={() => setSheet('expense')}>Thêm khoản chi</button>
                <button className="primary" onClick={() => setSheet('income')}>Thêm khoản thu</button>
              </>
            )}
            {sheet === 'expense' && state && <AddExpense state={state} onDone={finishSheet} />}
            {sheet === 'income' && state && <AddIncome state={state} onDone={finishSheet} />}
            <button onClick={() => setSheet(null)}>Đóng</button>
          </div>
        </div>
      )}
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
