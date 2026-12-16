import { existsSync, readFileSync } from 'node:fs'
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

describe('exported icon files', () => {
  it.each([
    ['apple-touch-icon.png', 180],
    ['icon-192.png', 192],
    ['icon-512.png', 512],
  ])('%s is %i px square with no alpha channel', (file, size) => {
    const png = readFileSync(`public/${file}`)
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect(png.readUInt32BE(16)).toBe(size)
    expect(png.readUInt32BE(20)).toBe(size)
    expect([0, 2, 3]).toContain(png[25]) // 4 = grey+alpha and 6 = RGBA would let iPhone paint black behind it
  })

  it('has a favicon drawn from the same wallet art, not the Vite template', () => {
    const favicon = readFileSync('public/favicon.svg', 'utf8')
    expect(favicon).toMatch(/<linearGradient/)
    expect(favicon).toContain('#9ec4ff')
    expect(favicon).toMatch(/rx="27"/)
    expect(favicon).not.toContain('#863bff')
  })
})

describe('icons wired into the app', () => {
  const html = readFileSync('index.html', 'utf8')
  const viteConfig = readFileSync('vite.config.ts', 'utf8')

  it('points the iPhone home-screen icon at the dedicated 180 px file', () => {
    expect(html).toMatch(/<link[^>]*rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png"/)
  })

  it('only mentions icon files that exist in public/', () => {
    const fromHtml = [...html.matchAll(/<link[^>]*rel="(?:icon|apple-touch-icon)"[^>]*href="\/([^"]+)"/g)].map((m) => m[1])
    const fromManifest = [...viteConfig.matchAll(/src:\s*'([^']+\.(?:png|svg))'/g)].map((m) => m[1])
    const fromAssets = [...(viteConfig.match(/includeAssets:\s*\[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1])
    const files = [...fromHtml, ...fromManifest, ...fromAssets]
    expect(files.length).toBeGreaterThanOrEqual(5)
    for (const file of files) expect(existsSync(`public/${file}`), file).toBe(true)
    expect(fromAssets).toContain('apple-touch-icon.png')
  })
})
