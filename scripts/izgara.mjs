// tam.mjs cikti sutun genislik yukseklik girdi... : oran koruyan izgara
import sharp from 'sharp'
const [, , o, n, w, h, ...f] = process.argv,
  N = +n,
  W = +w,
  H = +h
const l = await Promise.all(
  f.map(async (x, i) => ({
    input: await sharp(x)
      .resize(W - 8, H - 8, { fit: 'inside' })
      .toBuffer(),
    left: (i % N) * W,
    top: Math.floor(i / N) * H
  }))
)
await sharp({ create: { width: N * W, height: H * Math.ceil(f.length / N), channels: 3, background: '#888' } })
  .composite(l)
  .jpeg({ quality: 85 })
  .toFile(o)
