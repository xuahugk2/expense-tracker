import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync('design/icon.svg', 'utf8')

describe('icon source drawing', () => {
  it('is a full-bleed square with no rounded corners and no text', () => {
    expect(source).toMatch(/viewBox="0 0 120 120"/)
    const firstRect = source.match(/<rect[^>]*>/)?.[0] ?? ''
    expect(firstRect).toMatch(/width="120"/)
    expect(firstRect).toMatch(/height="120"/)
    expect(firstRect).not.toMatch(/\brx=/)
    expect(source).not.toMatch(/<text/)
  })

  it('uses the blue, violet and pink gradient as its background', () => {
    expect(source).toMatch(/<linearGradient/)
    for (const color of ['#9ec4ff', '#9a86ff', '#ff9fcb']) expect(source).toContain(color)
  })
})
