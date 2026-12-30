import { useCallback, useEffect, useState } from 'react'
import { requestPersistence } from './data/backup'
import { loadState } from './data/repo'
import type { AppState } from './domain/types'
import Loans from './ui/screens/Loans'
import Overview from './ui/screens/Overview'
import History from './ui/screens/History'
import Settings from './ui/screens/Settings'
import Stats from './ui/screens/Stats'
import Sheet from './ui/components/Sheet'
import TabBar, { TabIcon } from './ui/components/TabBar'
import type { TabId } from './ui/tabs'
import AddExpense from './ui/sheets/AddExpense'
import AddIncome from './ui/sheets/AddIncome'
import AddTransfer from './ui/sheets/AddTransfer'

export type { TabId }

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const [state, setState] = useState<AppState | null>(null)
  const [sheet, setSheet] = useState<null | 'choose' | 'expense' | 'income' | 'transfer'>(null)

  const reload = useCallback(async () => setState(await loadState()), [])
  const finishSheet = async () => {
    await reload()
    setSheet(null)
  }

  useEffect(() => {
    void reload()
    requestPersistence()
  }, [reload])

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); setTab('overview') }}>
          <span className="brand-mark">₫</span>
          <span><strong>Ví của tôi</strong><small>QUẢN LÝ TÀI CHÍNH</small></span>
        </a>
        <div className="sidebar-caption">KHÔNG GIAN CỦA BẠN</div>
        <TabBar tab={tab} onSelect={setTab} onAdd={() => setSheet('choose')} />
        <div className="sidebar-note"><span className="status-dot" /> Dữ liệu lưu trên thiết bị</div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div><p className="eyebrow">QUẢN LÝ TÀI CHÍNH CÁ NHÂN</p><p className="topbar-title">Theo dõi thu chi</p></div>
          <div className="topbar-meta"><span className="status-dot" /> Hoạt động ngoại tuyến</div>
          <button className="topbar-settings" aria-label="Mở cài đặt" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => setTab('settings')}><TabIcon id="settings" /></button>
        </header>
        <main className="screen">
          {!state && <div className="loading-state"><span className="loading-mark">₫</span><strong>Đang tải dữ liệu...</strong></div>}
          {state && tab === 'loans' && <Loans state={state} reload={reload} />}
          {state && tab === 'overview' && <Overview state={state} reload={reload} onOpenLoans={() => setTab('loans')} onOpenHistory={() => setTab('history')} onOpenTransfer={() => setSheet('transfer')} />}
          {state && tab === 'history' && <History state={state} reload={reload} onBack={() => setTab('overview')} />}
          {state && tab === 'stats' && <Stats state={state} />}
          {state && tab === 'settings' && <Settings state={state} reload={reload} />}
        </main>
      </div>

      {sheet && (
        <Sheet label={sheet === 'transfer' ? 'Chuyển tiền' : 'Thêm khoản'} onClose={() => setSheet(null)} closeOnBackdrop={sheet === 'choose'}>
          {sheet === 'choose' && <><button className="primary" onClick={() => setSheet('expense')}>Thêm khoản chi</button><button className="primary" onClick={() => setSheet('income')}>Thêm khoản thu</button></>}
          {sheet === 'expense' && state && <AddExpense state={state} onDone={finishSheet} />}
          {sheet === 'income' && state && <AddIncome state={state} onDone={finishSheet} />}
          {sheet === 'transfer' && <AddTransfer onDone={finishSheet} />}
          <button onClick={() => setSheet(null)}>Đóng</button>
        </Sheet>
      )}
    </div>
  )
}
