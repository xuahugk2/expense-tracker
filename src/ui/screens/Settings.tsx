import { useEffect, useState } from 'react'
import { BackupError, exportBackup, getLastBackupAt, parseBackup, restoreBackup } from '../../data/backup'
import {
  addPurpose, addSource, hidePurpose, hideSource, renamePurpose, renameSource, setInitialBalance, setInitialCashBalance,
} from '../../data/repo'
import { formatVnd, parseVnd } from '../../domain/money'
import { toIsoDate } from '../../domain/dates'
import type { AppState } from '../../domain/types'
import ListManager from '../components/ListManager'
import { riseClass } from '../motion'
import MoneyInput from '../components/MoneyInput'

export default function Settings({ state, reload }: { state: AppState; reload: () => void | Promise<void> }) {
  const [balance, setBalance] = useState(state.initialBalance ? formatVnd(state.initialBalance).replace('₫', '') : '')
  const [balanceError, setBalanceError] = useState('')
  const [cashBalance, setCashBalance] = useState(state.initialCashBalance ? formatVnd(state.initialCashBalance).replace('₫', '') : '')
  const [cashBalanceError, setCashBalanceError] = useState('')
  const [lastBackup, setLastBackup] = useState<string | null>(null)
  const [importError, setImportError] = useState('')
  const [pending, setPending] = useState<AppState | null>(null)

  useEffect(() => {
    getLastBackupAt().then(setLastBackup)
  }, [])

  const saveBalance = async () => {
    const trimmed = balance.trim()
    const value = trimmed === '0' ? 0 : parseVnd(trimmed)
    if (value === null) {
      setBalanceError('Nhập một số tiền hợp lệ, ví dụ 5.000.000.')
      return
    }
    setBalanceError('')
    await setInitialBalance(value)
    await reload()
  }

  const saveCashBalance = async () => {
    const trimmed = cashBalance.trim()
    const value = trimmed === '0' ? 0 : parseVnd(trimmed)
    if (value === null) {
      setCashBalanceError('Nhập một số tiền hợp lệ, ví dụ 500.000.')
      return
    }
    setCashBalanceError('')
    await setInitialCashBalance(value)
    await reload()
  }

  const doExport = async () => {
    const json = await exportBackup()
    const file = new File([json], `chi-tieu-${toIsoDate(new Date())}.json`, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] })
      } else {
        const url = URL.createObjectURL(file)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      // Dismissing the share sheet is not an error.
    }
    setLastBackup(await getLastBackupAt())
  }

  const chooseFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setPending(null)
    try {
      setPending(parseBackup(await file.text()))
      setImportError('')
    } catch (e) {
      setImportError(e instanceof BackupError ? e.message : 'File sao lưu không đọc được.')
    }
  }

  const confirmImport = async () => {
    if (!pending) return
    try {
      await restoreBackup(pending)
      setPending(null)
      await reload()
    } catch {
      setPending(null)
      setImportError('Không nhập được. Dữ liệu hiện tại được giữ nguyên.')
    }
  }

  return (
    <div className="settings">
      <h1>Cài đặt</h1>

      <section {...riseClass('card', 0)}>
        <h2>Số dư ban đầu</h2>
        <MoneyInput label="Số dư ban đầu" value={balance} onChange={setBalance} error={balanceError} />
        <button onClick={saveBalance}>Lưu số dư ban đầu</button>
      </section>

      <section {...riseClass('card', 1)}>
        <h2>Tiền mặt ban đầu</h2>
        <MoneyInput label="Tiền mặt ban đầu" value={cashBalance} onChange={setCashBalance} error={cashBalanceError} />
        <button onClick={saveCashBalance}>Lưu tiền mặt ban đầu</button>
      </section>

      <ListManager
        riseIndex={2}
        title="Mục đích chi"
        newLabel="Tên mục đích mới"
        addLabel="Thêm mục đích"
        items={state.purposes}
        onAdd={async (n) => { await addPurpose(n); await reload() }}
        onRename={async (id, n) => { await renamePurpose(id, n); await reload() }}
        onHide={async (id) => { await hidePurpose(id); await reload() }}
      />
      <ListManager
        riseIndex={3}
        title="Nguồn thu"
        newLabel="Tên nguồn thu mới"
        addLabel="Thêm nguồn thu"
        items={state.sources}
        onAdd={async (n) => { await addSource(n); await reload() }}
        onRename={async (id, n) => { await renameSource(id, n); await reload() }}
        onHide={async (id) => { await hideSource(id); await reload() }}
      />

      <section {...riseClass('card', 4)}>
        <h2>Sao lưu</h2>
        <p>Lần sao lưu gần nhất: {lastBackup ? new Date(lastBackup).toLocaleString('vi-VN') : 'Chưa sao lưu'}</p>
        <button onClick={doExport}>Xuất sao lưu</button>
        <div className="field">
          <label htmlFor="backup-file">Chọn file sao lưu</label>
          <input id="backup-file" type="file" accept="application/json,.json" onChange={(e) => chooseFile(e.target)} />
          {importError && <p className="error">{importError}</p>}
        </div>
        {pending && (
          <div className="confirm">
            <p>Nhập sao lưu sẽ thay thế toàn bộ dữ liệu hiện tại.</p>
            <button onClick={confirmImport}>Xác nhận nhập</button>
            <button onClick={() => setPending(null)}>Hủy</button>
          </div>
        )}
      </section>

      <p className="muted version">Phiên bản {__APP_VERSION__}</p>
    </div>
  )
}
