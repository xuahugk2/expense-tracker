// Regenerates the app icons from design/icon.svg.
// Needs the `sharp` image library (not a project dependency): run from an environment that has it.
//   node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const sharp = createRequire(import.meta.url)('sharp')
const source = readFileSync('design/icon.svg', 'utf8')

// iPhone rounds the corners itself and paints black behind transparent pixels,
// so every PNG is flattened to plain RGB.
async function png(size, file) {
  await sharp(Buffer.from(source))
    .resize(size, size)
    .flatten({ background: '#9a86ff' })
    .removeAlpha()
    .png()
    .toFile(file)
  console.log(`wrote ${file} (${size}x${size})`)
}

await png(180, 'public/apple-touch-icon.png')
await png(192, 'public/icon-192.png')
await png(512, 'public/icon-512.png')

// Browser tabs show the favicon as-is, so it gets rounded corners.
const favicon = source
  .replace(' width="1024" height="1024"', '')
  .replace('<rect id="background" width="120" height="120"', '<rect id="background" width="120" height="120" rx="27"')
writeFileSync('public/favicon.svg', favicon)
console.log('wrote public/favicon.svg')
