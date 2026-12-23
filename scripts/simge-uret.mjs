// Uygulama simgelerini logodan üretir (manifest bu dosyaları kullanır)
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/favicon.svg', 'utf8'),
  dolu = svg.replace('rx="200"', ''),
  maske = dolu
    .replace('<g fill', '<g transform="translate(512 512) scale(.8) translate(-512 -512)" fill')
    .replace(
      '<path fill="#E2C08E"',
      '<path transform="translate(512 512) scale(.8) translate(-512 -512)" fill="#E2C08E"'
    )
for (const [ad, s, b] of [
  ['192', svg, 192],
  ['512', svg, 512],
  ['maske', maske, 512]
])
  await sharp(Buffer.from(s), { density: 144 })
    .resize(b)
    .png({ compressionLevel: 9 })
    .toFile(`public/img/uygulama-${ad}.png`)
