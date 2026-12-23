// Maketin katman listesi: node scripts/photoshop/maket/katman.mjs <çekim klasörü> <ekranlar klasörü> <çıktı klasörü>
// Çekimler (laptop, telefon, gölge, zemin) ve tasarım ekranları tasarim.jsx'in okuduğu listeye dönüşür
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import sharp from 'sharp'
const [, , K, E, C] = process.argv,
  olcu = JSON.parse(readFileSync(`${K}/maket.json`)),
  W = 2400,
  H = 1500
mkdirSync(`${C}/kaynak`, { recursive: true })
// Boş kenarları kesilmiş görsel katmanı
async function gorsel(ad, dosya, girdi) {
  const { data, info } = await sharp(girdi)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
    .png()
    .toBuffer({ resolveWithObject: true })
  writeFileSync(`${C}/kaynak/${dosya}`, data)
  return {
    t: 'i',
    ad,
    dosya,
    x: -(info.trimOffsetLeft || 0),
    y: -(info.trimOffsetTop || 0),
    w: info.width,
    h: info.height
  }
}
async function zemin(ad) {
  await sharp(`${K}/${ad}-zemin.png`)
    .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
    .toFile(`${C}/kaynak/${ad}-zemin.jpg`)
  return { t: 'i', ad: 'zemin', dosya: `${ad}-zemin.jpg`, x: 0, y: 0, w: W, h: H }
}
const ekran = async (dosya, cikti) => {
    await sharp(`${E}/${dosya}`).toFile(`${C}/kaynak/${cikti}`)
    return cikti
  },
  cokgen = n => [{ k: true, o: 0, n: n.map(([x, y]) => [x, y, null, null, null, null]) }]

// 1. Laptop: ekranda ana sayfa
const L = olcu.laptop.ekran,
  [lx, ly, lw, lh] = [L.x, L.y, L.w, L.h].map(Math.round)
const laptop = {
  ad: 'laptop',
  dosya: 'mockup-web',
  w: W,
  h: H,
  zemin: 'FFFFFF',
  c: [
    {
      t: 'g',
      ad: 'laptop',
      c: [
        {
          t: 'p',
          ad: 'yansima',
          op: 5,
          dolgu: 'FFFFFF',
          yol: cokgen([
            [lx + lw * 0.57, ly],
            [lx + lw, ly],
            [lx + lw, ly + lh * 0.62],
            [lx + lw * 0.82, ly + lh],
            [lx + lw * 0.29, ly + lh]
          ])
        },
        { t: 'i', ad: 'ekran', dosya: await ekran('normal.jpg', 'ekran-web.jpg'), x: lx, y: ly, w: lw, h: lh },
        await gorsel('govde', 'laptop.png', `${K}/laptop.png`),
        await gorsel('golge', 'laptop-golge.png', `${K}/laptop-golge.png`)
      ]
    },
    await zemin('laptop')
  ]
}
// 2. Üç telefon: ana sayfa, uygulama, oda detayı
const telefonlar = []
for (const [i, no] of [1, 8, 5].entries()) {
  const q = olcu.telefon.ekran[i],
    x = Math.round(q.x),
    y = Math.round(q.y),
    parca = await sharp(`${K}/telefon.png`)
      .extract({ left: i * 800, top: 0, width: 800, height: H })
      .png()
      .toBuffer(),
    govde = await gorsel('cerceve', `telefon-${i + 1}.png`, parca)
  govde.x += i * 800
  telefonlar.push({
    t: 'g',
    ad: 'telefon ' + ['anasayfa', 'uygulama', 'oda'][i],
    c: [
      {
        t: 'i',
        ad: 'ekran',
        dosya: await ekran(`mobil-ekran${no}.jpg`, `ekran-mobil${i + 1}.jpg`),
        x,
        y,
        w: 390,
        h: 844,
        maske: { x, y, w: 390, h: 844, q: Array(4).fill([q.R, q.R]) }
      },
      govde,
      await gorsel('golge', `telefon-golge-${i}.png`, `${K}/telefon-golge-${i}.png`)
    ]
  })
}
const telefon = {
  ad: 'telefon',
  dosya: 'mockup-mobil',
  w: W,
  h: H,
  zemin: 'FFFFFF',
  c: [...telefonlar, await zemin('telefon')]
}
// Listeler yukarıdan aşağıya yazıldı, Photoshop alttan üste kurar
const cevir = n => {
  if (n.c) n.c.reverse().forEach(cevir)
  return n
}
for (const p of [laptop, telefon]) writeFileSync(`${C}/maket-${p.ad}.json`, JSON.stringify(cevir(p)))
