// Regenerates the app icons from design/icon.png (1024 px square, no rounded corners).
// Needs the `sharp` image library (not a project dependency): run from an environment that has it.
//   node scripts/make-icons.mjs
import { createRequire } from 'node:module'

const sharp = createRequire(import.meta.url)('sharp')
const source = 'design/icon.png'

// iPhone rounds the corners itself and paints black behind transparent pixels,
// so the app icons are plain square RGB.
async function png(size, file) {
  await sharp(source).resize(size, size).removeAlpha().png().toFile(file)
  console.log(`wrote ${file} (${size}x${size})`)
}

await png(180, 'public/apple-touch-icon.png')
await png(192, 'public/icon-192.png')
await png(512, 'public/icon-512.png')

// Browser tabs show the favicon as-is, so it gets rounded corners.
const mask = Buffer.from('<svg width="64" height="64"><rect width="64" height="64" rx="14"/></svg>')
await sharp(source)
  .resize(64, 64)
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toFile('public/favicon.png')
console.log('wrote public/favicon.png (64x64)')
