import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('icon source image', () => {
  it('is a 1024 px square with no alpha channel', () => {
    const png = readFileSync('design/icon.png')
    expect(png.readUInt32BE(16)).toBe(1024)
    expect(png.readUInt32BE(20)).toBe(1024)
    expect(png[25]).toBe(2)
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

  it('has a 64 px favicon with transparent corners', () => {
    const png = readFileSync('public/favicon.png')
    expect(png.readUInt32BE(16)).toBe(64)
    expect(png[25]).toBe(6)
  })
})

describe('icons wired into the app', () => {
  const html = readFileSync('index.html', 'utf8')
  const viteConfig = readFileSync('vite.config.ts', 'utf8')

  it('points the iPhone home-screen icon at the dedicated 180 px file', () => {
    expect(html).toMatch(/<link[^>]*rel="apple-touch-icon"[^>]*href="\/apple-touch-icon\.png"/)
  })

  it('uses the PNG favicon', () => {
    expect(html).toMatch(/<link[^>]*rel="icon"[^>]*href="\/favicon\.png"/)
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
