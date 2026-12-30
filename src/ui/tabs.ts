export type TabId = 'overview' | 'history' | 'stats' | 'loans' | 'settings'

export const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'history', label: 'Lịch sử' },
  { id: 'stats', label: 'Thống kê' },
  { id: 'loans', label: 'Vay nợ' },
  { id: 'settings', label: 'Cài đặt' },
]
