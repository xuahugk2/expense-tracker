import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/index.css', 'utf8')
const html = readFileSync('index.html', 'utf8')

function vars(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out.set(m[1], m[2].trim())
  return out
}

const rootMatch = css.match(/:root\s*\{([^}]*)\}/)
const darkMatch = css.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/)
const light = vars(rootMatch?.[1] ?? '')
const dark = vars(darkMatch?.[1] ?? '')

const PALETTE = [
  '--bg-1', '--bg-2', '--bg-3', '--glass', '--glass-border', '--shadow', '--text', '--muted',
  '--accent', '--accent-2', '--income', '--expense', '--loan',
]

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const luminance = ([r, g, b]: [number, number, number]) => {
  const f = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}
const ratio = (a: [number, number, number], b: [number, number, number]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
function overBackground(glass: string, bg: string): [number, number, number] {
  const m = glass.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/)
  if (!m) throw new Error(`--glass must be rgba(): ${glass}`)
  const alpha = Number(m[4])
  const top = [Number(m[1]), Number(m[2]), Number(m[3])]
  const base = rgb(bg)
  return [0, 1, 2].map((i) => Math.round(alpha * top[i] + (1 - alpha) * base[i])) as [number, number, number]
}

describe('design tokens', () => {
  it('defines every palette token for light and for dark, and the shared motion and shape tokens', () => {
    for (const name of PALETTE) {
      expect(light.has(name), `light ${name}`).toBe(true)
      expect(dark.has(name), `dark ${name}`).toBe(true)
    }
    expect(light.get('--radius-card')).toBe('24px')
    expect(light.get('--dur')).toBe('340ms')
    expect(light.get('--ease')).toBe('cubic-bezier(.22,1,.36,1)')
    expect(light.get('--rise-step')).toBe('55ms')
  })

  it('reaches 4.5:1 contrast for text, muted and the money colors on glass over every background stop, in both modes', () => {
    for (const [mode, palette] of [['light', light], ['dark', new Map([...light, ...dark])]] as const) {
      for (const stop of ['--bg-1', '--bg-2', '--bg-3']) {
        const surface = overBackground(palette.get('--glass')!, palette.get(stop)!)
        for (const name of ['--text', '--muted', '--income', '--expense', '--loan']) {
          const value = ratio(rgb(palette.get(name)!), surface)
          expect(value, `${mode} ${name} on glass over ${stop}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})

describe('primary buttons', () => {
  it('keep white text readable (4.5:1) on both gradient ends, in both modes', () => {
    for (const [mode, palette] of [['light', light], ['dark', new Map([...light, ...dark])]] as const) {
      for (const name of ['--accent', '--accent-2']) {
        const value = ratio([255, 255, 255], rgb(palette.get(name)!))
        expect(value, `${mode} white on ${name}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('accessibility and robustness rules in the stylesheet', () => {
  it('turns every animation off for reduced motion', () => {
    const block = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
    expect(block).toMatch(/\.rise[\s\S]*animation:\s*none/)
    expect(block).toMatch(/\.sheet/)
  })

  it('falls back to a near-opaque card without backdrop-filter', () => {
    const block =
      css.match(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
    const alpha = block.match(/\.card[^{]*\{[^}]*background:\s*rgba\([^)]*,\s*([\d.]+)\)/)?.[1]
    expect(Number(alpha)).toBeGreaterThanOrEqual(0.9)
  })

  it('keeps big amounts inside the card and the tab bar above the home indicator', () => {
    expect(css).toMatch(/\.big[^{]*\{[^}]*font-size:\s*clamp\(/)
    expect(css).toMatch(/\.big[^{]*\{[^}]*overflow-wrap:\s*anywhere/)
    expect(css).toMatch(/\.card[^{]*\{[^}]*overflow-wrap:\s*break-word/)
    expect(css).toMatch(/\.tabbar[^{]*\{[^}]*env\(safe-area-inset-bottom/)
  })

  it('uses the system font with equal-width digits', () => {
    expect(css).toMatch(/font-family:\s*(system-ui|-apple-system)/)
    expect(css).toMatch(/font-variant-numeric:\s*tabular-nums/)
  })

  it('has one theme-color tag per color scheme', () => {
    const tags = [...html.matchAll(/<meta\s+name="theme-color"[^>]*>/g)].map((m) => m[0])
    expect(tags.some((t) => t.includes('(prefers-color-scheme: light)'))).toBe(true)
    expect(tags.some((t) => t.includes('(prefers-color-scheme: dark)'))).toBe(true)
  })
})

describe('regressions in the interface', () => {
  const darkAll = new Map([...light, ...dark])

  it('keeps text readable on the real surfaces in both modes', () => {
    for (const [mode, palette] of [['light', light], ['dark', darkAll]] as const) {
      for (const surface of ['--page', '--surface', '--surface-soft']) {
        for (const name of ['--text', '--muted', '--income', '--expense', '--loan']) {
          const value = ratio(rgb(palette.get(name)!), rgb(palette.get(surface)!))
          expect(value, `${mode} ${name} on ${surface}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it('never paints a fixed white background that ignores dark mode', () => {
    expect(css).not.toMatch(/background:\s*#fff(fff)?\b/)
  })

  it('does not stretch checkboxes like text inputs', () => {
    expect(css).toMatch(/input\[type=checkbox\]\s*\{[^}]*width:\s*20px[^}]*height:\s*20px/)
  })

  it('has no text smaller than 12px', () => {
    for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12)
  })
})
