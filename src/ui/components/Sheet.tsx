import type { ReactNode } from 'react'

export default function Sheet(props: {
  label: string
  onClose: () => void
  closeOnBackdrop?: boolean
  children: ReactNode
}) {
  return (
    <div className="sheet-backdrop" onClick={props.closeOnBackdrop === false ? undefined : props.onClose}>
      <div className="sheet" role="dialog" aria-label={props.label} onClick={(e) => e.stopPropagation()}>
        {props.children}
      </div>
    </div>
  )
}
