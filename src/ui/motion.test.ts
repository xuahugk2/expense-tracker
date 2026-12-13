import { describe, expect, it } from 'vitest'
import { riseProps } from './motion'

describe('riseProps', () => {
  it('lets the first eight elements rise with an increasing delay index', () => {
    expect(riseProps(0)).toEqual({ className: 'rise', style: { '--i': 0 } })
    expect(riseProps(7)).toEqual({ className: 'rise', style: { '--i': 7 } })
  })
  it('shows later elements at once', () => {
    expect(riseProps(8)).toEqual({ className: '', style: undefined })
    expect(riseProps(40)).toEqual({ className: '', style: undefined })
  })
})
