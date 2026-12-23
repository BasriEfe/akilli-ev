// Maket sahnesini tarayıcıda çeker, katman resimlerini yazar: node scripts/photoshop/maket/cek.mjs <çıktı klasörü> [örnek sayısı]
import { writeFileSync, mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { ac } from '../../cek.mjs'
const [, , K, n = '160'] = process.argv
mkdirSync(K, { recursive: true })
const t = await ac({ w: 1200, h: 800, dpr: 1 }),
  { s } = t
await s.goto('http://localhost:5173/scripts/photoshop/maket/index.html')
await s.waitForFunction('window.maket', null, { timeout: 60000 })
const coz = d => sharp(Buffer.from(d.split(',')[1], 'base64')),
  bilgi = {}
// Gölge katmanı: gölgeli ve gölgesiz masanın farkı, siyah renkte saydamlık olur
async function golge(a, b, yol) {
  const { data: x, info } = await coz(a).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
    y = await coz(b).removeAlpha().raw().toBuffer(),
    o = Buffer.alloc(info.width * info.height * 4)
  for (let i = 0, j = 0; j < x.length; i += 4, j += 3) {
    const p = y[j] + y[j + 1] + y[j + 2] || 1,
      g = 1 - (x[j] + x[j + 1] + x[j + 2]) / p
    o[i] = 8
    o[i + 1] = 12
    o[i + 2] = 22
    o[i + 3] = Math.max(0, Math.min(255, Math.round(g * 255)))
  }
  await sharp(o, { raw: { width: info.width, height: info.height, channels: 4 } })
    .blur(0.8)
    .png()
    .toFile(yol)
}
for (const ad of ['laptop', 'telefon']) {
  const o = await s.evaluate(([ad, n]) => window.maket[ad](n), [ad, +n])
  await coz(o[ad]).png().toFile(`${K}/${ad}.png`)
  await golge(o.golgeli, o.bos, `${K}/${ad}-golge.png`)
  await coz(o.bos).png().toFile(`${K}/${ad}-zemin.png`)
  bilgi[ad] = { ekran: o.ekran, ufuk: o.ufuk }
}
writeFileSync(`${K}/maket.json`, JSON.stringify(bilgi))
console.log(JSON.stringify(bilgi), t.hata.slice(0, 3))
await t.t.close()
