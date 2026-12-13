import type { CSSProperties } from 'react'

const MAX_ANIMATED = 8

/** Props for the "rise from below" entrance; only the first eight elements of a screen animate. */
export function riseProps(index: number): { className: string; style: CSSProperties | undefined } {
  if (index < 0 || index >= MAX_ANIMATED) return { className: '', style: undefined }
  return { className: 'rise', style: { '--i': index } as CSSProperties }
}
