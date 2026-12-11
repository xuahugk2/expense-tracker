import type { IsoDate } from './types'

function parts(d: IsoDate): [number, number, number] {
  const [y, m, day] = d.split('-').map(Number)
  return [y, m, day]
}

function fromUtc(ms: number): IsoDate {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export function toIsoDate(d: Date): IsoDate {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function addDays(d: IsoDate, n: number): IsoDate {
  const [y, m, day] = parts(d)
  return fromUtc(Date.UTC(y, m - 1, day + n))
}

/** 1 = Monday … 7 = Sunday */
export function isoWeekday(d: IsoDate): number {
  const [y, m, day] = parts(d)
  const js = new Date(Date.UTC(y, m - 1, day)).getUTCDay()
  return js === 0 ? 7 : js
}
