// Photoshop çıktılarını sitenin kullandığı görsellere çevirir: node scripts/photoshop-web.mjs <durumlar klasörü> <çıktı klasörü>
import sharp from 'sharp'
const [, , D, C] = process.argv
const LISTE = [
  [`${D}/normal`, 'web-normal', 1440],
  [`${D}/hover`, 'web-hover', 1440],
  [`${D}/slayt2`, 'web-slayt', 1440],
  [`${D}/izgara`, 'web-izgara', 1440],
  [`${C}/mobil-ekran1`, 'mobil-ana', 390],
  [`${C}/mobil-ekran2`, 'mobil-menu', 390],
  [`${C}/mobil-ekran5`, 'mobil-oda', 390],
  [`${C}/mobil-ekran8`, 'mobil-ev', 390],
  [`${C}/mockup-web`, 'maket-laptop', 1600],
  [`${C}/mockup-mobil`, 'maket-telefon', 1600],
  [`${C}/moodboard`, 'moodboard', 1440],
  // Wireframe'in iki web sayfasının üst kısmı
  [`${C}/wireframe`, 'wireframe', 1440, { left: 40, top: 40, width: 3200, height: 2000 }]
]
for (const [kaynak, ad, en, kes] of LISTE) {
  const g = sharp(kaynak + '.jpg')
  if (kes) g.extract(kes)
  const b = await g.resize(en).webp({ quality: 82 }).toFile(`public/photoshop/${ad}.webp`)
  console.log(ad.padEnd(14), b.width + '×' + b.height, Math.round(b.size / 1024) + ' KB')
}
