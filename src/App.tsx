import { useCallback, useEffect, useState } from 'react'
import { requestPersistence } from './data/backup'
import { loadState } from './data/repo'
import type { AppState } from './domain/types'
import Loans from './ui/screens/Loans'
import Overview from './ui/screens/Overview'
import Settings from './ui/screens/Settings'
import Stats from './ui/screens/Stats'
import Sheet from './ui/components/Sheet'
import TabBar from './ui/components/TabBar'
import type { TabId } from './ui/tabs'
import AddExpense from './ui/sheets/AddExpense'
import AddIncome from './ui/sheets/AddIncome'
import AddTransfer from './ui/sheets/AddTransfer'

export type { TabId }

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const [state, setState] = useState<AppState | null>(null)
  const [sheet, setSheet] = useState<null | 'choose' | 'expense' | 'income' | 'transfer'>(null)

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
        {state && tab === 'overview' && <Overview state={state} reload={reload} onOpenLoans={() => setTab('loans')} onOpenTransfer={() => setSheet('transfer')} />}
        {state && tab === 'stats' && <Stats state={state} />}
        {state && tab === 'settings' && <Settings state={state} reload={reload} />}
      </main>
      <TabBar tab={tab} onSelect={setTab} onAdd={() => setSheet('choose')} />
      {sheet && (
        <Sheet label={sheet === 'transfer' ? 'Chuyển tiền' : 'Thêm khoản'} onClose={() => setSheet(null)} closeOnBackdrop={sheet === 'choose'}>
          {sheet === 'choose' && (
            <>
              <button className="primary" onClick={() => setSheet('expense')}>Thêm khoản chi</button>
              <button className="primary" onClick={() => setSheet('income')}>Thêm khoản thu</button>
            </>
          )}
          {sheet === 'expense' && state && <AddExpense state={state} onDone={finishSheet} />}
          {sheet === 'income' && state && <AddIncome state={state} onDone={finishSheet} />}
          {sheet === 'transfer' && <AddTransfer onDone={finishSheet} />}
          <button onClick={() => setSheet(null)}>Đóng</button>
        </Sheet>
      )}
    </div>
  )
}
