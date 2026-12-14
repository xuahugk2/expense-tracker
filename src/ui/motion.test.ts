import { describe, expect, it } from 'vitest'
import { riseClass, riseProps } from './motion'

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

describe('riseClass', () => {
  it('adds the rise class to a base class name for the first eight elements', () => {
    expect(riseClass('card', 1)).toEqual({ className: 'card rise', style: { '--i': 1 } })
    expect(riseClass('', 0)).toEqual({ className: 'rise', style: { '--i': 0 } })
  })
  it('leaves later elements with just the base class', () => {
    expect(riseClass('card', 9)).toEqual({ className: 'card', style: undefined })
  })
})
