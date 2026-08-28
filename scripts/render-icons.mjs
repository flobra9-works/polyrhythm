import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')
const icons = join(pub, 'icons')

/** [source svg, output name, pixel size] */
const TARGETS = [
  ['icon.svg', 'icon-1024.png', 1024],
  ['icon.svg', 'icon-512.png', 512],
  ['icon.svg', 'icon-192.png', 192],
  ['icon.svg', 'apple-touch-icon.png', 180],
  ['icon.svg', 'icon-32.png', 32],
  ['icon-maskable.svg', 'icon-maskable-512.png', 512],
  ['icon-maskable.svg', 'icon-maskable-192.png', 192],
]

await mkdir(icons, { recursive: true })

for (const [source, name, size] of TARGETS) {
  const svg = await readFile(join(pub, source))
  const png = await sharp(svg, { density: 400 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()
  await writeFile(join(icons, name), png)
  console.log(`${name.padEnd(26)} ${size}×${size}  ${(png.length / 1024).toFixed(1)} kB`)
}
