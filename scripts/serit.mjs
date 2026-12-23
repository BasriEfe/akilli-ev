// Uzun sayfa görüntüsünü yan yana sütunlara böler: serit.mjs cikti sutunGenislik parcaYukseklik girdi...
import sharp from 'sharp'
const [, , o, cw, ph, ...f] = process.argv,
  C = +cw,
  P = +ph,
  par = []
for (const x of f) {
  const m = await sharp(x).metadata(),
    h = Math.round((m.height * C) / m.width),
    b = await sharp(x).resize(C).toBuffer()
  for (let y = 0; y < h; y += P)
    par.push(
      await sharp(b)
        .extract({ left: 0, top: y, width: C, height: Math.min(P, h - y) })
        .toBuffer()
    )
}
await sharp({ create: { width: par.length * (C + 10), height: P, channels: 3, background: '#888' } })
  .composite(par.map((input, i) => ({ input, left: i * (C + 10), top: 0 })))
  .jpeg({ quality: 82 })
  .toFile(o)
