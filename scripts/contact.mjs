// Birden çok görseli tek sayfada yan yana gösterir (kontrol amaçlı). node contact.mjs çıktı.jpg genişlik a b c
import sharp from 'sharp'
const [, , out, w, ...f] = process.argv,
  W = +w
const im = await Promise.all(
  f.map(x =>
    sharp(x).resize(W, W, { fit: 'contain', background: '#f3ead9' }).flatten({ background: '#f3ead9' }).toBuffer()
  )
)
await sharp({ create: { width: W * im.length, height: W, channels: 3, background: '#fff' } })
  .composite(im.map((input, i) => ({ input, left: i * W, top: 0 })))
  .jpeg({ quality: 82 })
  .toFile(out)
