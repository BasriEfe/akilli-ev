// Ortam ışığı haritasını küçültür: node scripts/hdr-kucult.mjs girdi.hdr cikti.hdr 512
import { readFileSync, writeFileSync } from 'node:fs'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'
const [, , g, c, en = 512] = process.argv,
  b = readFileSync(g),
  h = new HDRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)),
  k = h.width / en,
  W = +en,
  H = h.height / k
const cikti = [Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${H} +X ${W}\n`)]
for (let y = 0; y < H; y++) {
  const s = new Uint8Array(W * 4)
  for (let x = 0; x < W; x++) {
    const t = [0, 0, 0]
    for (let j = 0; j < k; j++)
      for (let i = 0; i < k; i++)
        for (let q = 0; q < 3; q++) t[q] += h.data[((y * k + j) * h.width + x * k + i) * 4 + q] / k / k
    const m = Math.max(...t)
    if (m > 1e-32) {
      const e = Math.ceil(Math.log2(m) + 1e-9),
        f = 256 / 2 ** e
      for (let q = 0; q < 3; q++) s[q * W + x] = Math.min(255, t[q] * f)
      s[3 * W + x] = e + 128
    }
  }
  const o = [2, 2, W >> 8, W & 255]
  for (let q = 0; q < 4; q++) {
    let i = q * W
    const son = i + W
    while (i < son) {
      let r = 1
      while (i + r < son && r < 127 && s[i + r] === s[i]) r++
      if (r > 3) {
        o.push(128 + r, s[i])
        i += r
      } else {
        let n = 0
        const d = []
        while (i + n < son && n < 128) {
          if (i + n + 3 < son && s[i + n] === s[i + n + 1] && s[i + n] === s[i + n + 2] && s[i + n] === s[i + n + 3])
            break
          d.push(s[i + n])
          n++
        }
        o.push(n, ...d)
        i += n
      }
    }
  }
  cikti.push(Buffer.from(o))
}
writeFileSync(c, Buffer.concat(cikti))
console.log(h.width, h.height, '->', W, H)
