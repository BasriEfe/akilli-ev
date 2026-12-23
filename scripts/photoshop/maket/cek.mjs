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
    // Masanın dışında (arka plan) iki resim de boştur, orada gölge olmaz
    const p = y[j] + y[j + 1] + y[j + 2],
      g = p < 9 ? 0 : 1 - (x[j] + x[j + 1] + x[j + 2]) / p
    o[i] = 8
    o[i + 1] = 12
    o[i + 2] = 22
    const v = Math.min(255, Math.round(g * 255))
    o[i + 3] = v < 2 ? 0 : v
  }
  await sharp(o, { raw: { width: info.width, height: info.height, channels: 4 } })
    .blur(0.8)
    .png()
    .toFile(yol)
}
// Laptopun arkası: bulanık salon. Masa uzaklaştıkça netliğini kaybeder
async function arkaPlan(masa, ufuk) {
  const W = 2400,
    H = 1500,
    u = Math.round(ufuk),
    net = await coz(masa).png().toBuffer(),
    perde = (a, b, ters) =>
      Buffer.from(
        `<svg width="${W}" height="${H}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${a}" y2="${b}"><stop offset="0" stop-opacity="${ters ? 0 : 1}"/><stop offset="1" stop-opacity="${ters ? 1 : 0}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`
      ),
    kes = (g, p) =>
      sharp(g)
        .composite([{ input: p, blend: 'dest-in' }])
        .png()
        .toBuffer(),
    salon = await sharp('public/img/oda-salon.webp').resize(W, H).blur(20).modulate({ brightness: 0.94 }).toBuffer(),
    puslu = await sharp(net).blur(9).png().toBuffer()
  return sharp(salon)
    .composite([
      { input: await kes(net, perde(u + 20, u + 120, true)) },
      { input: await kes(puslu, perde(u + 40, u + 460, false)) }
    ])
    .png()
    .toBuffer()
}
for (const ad of ['laptop', 'telefon']) {
  const o = await s.evaluate(([ad, n]) => window.maket[ad](n), [ad, +n])
  await coz(o[ad]).png().toFile(`${K}/${ad}.png`)
  for (const [i, g] of [o.golgeli].flat().entries())
    await golge(g, o.bos, `${K}/${ad}-golge${ad === 'telefon' ? '-' + i : ''}.png`)
  await (ad === 'laptop' ? sharp(await arkaPlan(o.bos, o.ufuk)) : coz(o.bos)).png().toFile(`${K}/${ad}-zemin.png`)
  bilgi[ad] = { ekran: o.ekran, ufuk: o.ufuk }
}
writeFileSync(`${K}/maket.json`, JSON.stringify(bilgi))
console.log(JSON.stringify(bilgi), t.hata.slice(0, 3))
await t.t.close()
