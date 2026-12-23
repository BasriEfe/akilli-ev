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
  return { t: 'i', ad: 'Zemin', dosya: `${ad}-zemin.jpg`, x: 0, y: 0, w: W, h: H }
}
const ekran = async (dosya, cikti) => {
    await sharp(`${E}/${dosya}`).toFile(`${C}/kaynak/${cikti}`)
    return cikti
  },
  cokgen = n => [{ k: true, o: 0, n: n.map(([x, y]) => [x, y, null, null, null, null]) }]

// 1. Laptop: ekranda ana sayfa
const L = olcu.laptop.ekran,
  [lx, ly] = [Math.round(L.x), Math.round(L.y)]
const laptop = {
  ad: 'Laptop',
  dosya: 'mockup-web',
  w: W,
  h: H,
  zemin: 'FFFFFF',
  c: [
    {
      t: 'g',
      ad: 'Laptop',
      c: [
        {
          t: 'p',
          ad: 'Yansima',
          op: 5,
          dolgu: 'FFFFFF',
          yol: cokgen([
            [lx + 820, ly],
            [lx + L.w, ly],
            [lx + L.w, ly + 560],
            [lx + 1180, ly + L.h],
            [lx + 420, ly + L.h]
          ])
        },
        { t: 'i', ad: 'Ekran', dosya: await ekran('normal.jpg', 'ekran-web.jpg'), x: lx, y: ly, w: 1440, h: 900 },
        await gorsel('Govde', 'laptop.png', `${K}/laptop.png`),
        await gorsel('Golge', 'laptop-golge.png', `${K}/laptop-golge.png`)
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
    govde = await gorsel('Cerceve', `telefon-${i + 1}.png`, parca)
  govde.x += i * 800
  telefonlar.push({
    t: 'g',
    ad: `Telefon ${i + 1}`,
    c: [
      {
        t: 'i',
        ad: 'Ekran',
        dosya: await ekran(`mobil-ekran${no}.jpg`, `ekran-mobil${i + 1}.jpg`),
        x,
        y,
        w: 390,
        h: 844,
        maske: { x, y, w: 390, h: 844, q: Array(4).fill([q.R, q.R]) }
      },
      govde
    ]
  })
}
const telefon = {
  ad: 'Telefon',
  dosya: 'mockup-mobil',
  w: W,
  h: H,
  zemin: 'FFFFFF',
  c: [...telefonlar, await gorsel('Golge', 'telefon-golge.png', `${K}/telefon-golge.png`), await zemin('telefon')]
}
// Listeler yukarıdan aşağıya yazıldı, Photoshop alttan üste kurar
const cevir = n => {
  if (n.c) n.c.reverse().forEach(cevir)
  return n
}
for (const p of [laptop, telefon]) writeFileSync(`${C}/maket-${p.ad.toLowerCase()}.json`, JSON.stringify(cevir(p)))
