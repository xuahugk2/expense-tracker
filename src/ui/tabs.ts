export type TabId = 'overview' | 'stats' | 'loans' | 'settings'

export const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'stats', label: 'Thống kê' },
  { id: 'loans', label: 'Vay nợ' },
  { id: 'settings', label: 'Cài đặt' },
]
