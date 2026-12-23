// Ham dokuları 1024px WebP'ye çevirir. Kullanım: node optimize-textures.mjs <ham> <çıktı>
import sharp from 'sharp'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
const [, , i, o] = process.argv
await Promise.all(
  readdirSync(i)
    .filter(f => f.endsWith('.jpg'))
    .map(f =>
      sharp(join(i, f))
        .resize(1024, 1024, { fit: 'inside' })
        .webp({ quality: f.includes('_nor') ? 86 : 78 })
        .toFile(join(o, f.replace('.jpg', '.webp')))
    )
)
