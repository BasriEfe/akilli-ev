// PSD çıktısı ile siteyi yan yana koyar, farkı ölçer:
// node scripts/photoshop/yanyana.mjs <PSD jpg klasörü> <çıktı klasörü> web|mobil [sayfa adı …]
// Site, PSD'nin çıkarıldığı saatte ve kaydırma konumlarında çekilir
import sharp from 'sharp'
import { ac2, hazir, gezdir, klasor } from './cikar.mjs'
import { WEB, MOBIL } from './sayfalar.mjs'
const [, , D, C, tur = 'web', ...sec] = process.argv,
  W = tur === 'web' ? 1440 : 390,
  H = tur === 'web' ? 900 : 844,
  K = klasor(C + '/')
const git = async (s, y, bekle = 500) => {
  await s.evaluate(y => {
    window.__lenis?.stop?.()
    scrollTo({ top: typeof y === 'string' ? eval(y) : y, behavior: 'instant' })
  }, y)
  await s.waitForTimeout(bekle)
}
const kes = async (s, y, h) => {
  const ust = Math.round(y),
    boy = Math.min(Math.round(h), H - ust)
  return { g: await s.screenshot({ clip: { x: 0, y: ust, width: W, height: boy } }), boy }
}

// Üst menü ve asistan düğmesi yalnız sayfanın başında görünür
const gizle = (s, v) =>
  s.evaluate(v => {
    let c = document.getElementById('yy')
    if (!c) document.head.append((c = Object.assign(document.createElement('style'), { id: 'yy' })))
    c.textContent = v ? '#ust, #btn-asistan { visibility: hidden !important }' : ''
  }, v)

// Ekran geçişi bitene kadar bekler: art arda iki kare aynı olunca o kareyi verir
async function durgun(s, clip) {
  let once = await s.screenshot({ clip })
  for (let i = 0; i < 12; i++) {
    await s.waitForTimeout(250)
    const k = await s.screenshot({ clip })
    if (k.equals(once)) break
    once = k
  }
  return once
}

// Sayfa tek seferde tam boy çekilir. Uygulama sayfasında kaydırırken yapışan telefon, durduğu yerlerde ayrıca çekilir
async function tamBoy(s, p) {
  const Q = p.bolumler.flatMap(b => b.parcalar || []),
    ek = []
  for (const q of Q) if (q.once) await s.evaluate(q.once)
  // Ekrana gelince başlayan uzun animasyonlar önce bitsin
  for (const b of p.bolumler) if (b.bekle > 2000) await git(s, b.y, b.bekle)
  await git(s, 0, 700)
  // Tam boy çekimde pencere ölçüsü değişir, geçiş hareketleri yeniden başlamasın
  await s.addStyleTag({ content: '*, *::before, *::after { transition: none !important }' })
  const tam = await s.screenshot({ fullPage: true })
  const durak = Q.filter(q => q.sabit)
  if (durak.length) durak.unshift({ y: 0, bekle: 900 }) // telefonun ilk ekranı
  for (const q of durak) {
    await gizle(s, q !== durak[0]) // menü yalnızca ilk karede görünür
    await git(s, q.y, q.bekle)
    const k = await s.evaluate(() => {
      const r = document.querySelector('.u-tel').getBoundingClientRect()
      return { x: Math.round(r.left), y: Math.round(scrollY), w: Math.round(r.width) }
    })
    ek.push({ input: await durgun(s, { x: k.x, y: 0, width: k.w, height: H }), left: k.x, top: k.y })
  }
  return ek.length ? sharp(tam).composite(ek).png().toBuffer() : tam
}

// Ana sayfa: sabitlenen sahneler tek kare, ötekiler ekran ekran çekilir
async function uzun(s, p) {
  const parcalar = []
  let y = 0,
    once = null
  for (const b of p.bolumler)
    for (let i = 0, n = b.her ? await s.evaluate(q => document.querySelectorAll(q).length, b.her) : 1; i < n; i++) {
      const yer = (b.parcalar || [b])[0],
        olc = () =>
          s.evaluate(
            ([q, i]) => {
              const r = document.querySelectorAll(q)[i].getBoundingClientRect()
              return { ust: r.top + scrollY, h: r.height, t: r.top }
            },
            [b.her || b.sec, i]
          )
      if (yer.y !== undefined) await git(s, yer.y, yer.bekle)
      let r = await olc()
      const g = { ust: r.ust, h: b.boy || Math.round(r.h), sabit: !!b.boy }
      if (g.sabit) {
        await gizle(s, y > 0)
        const k = await kes(s, r.t, g.h)
        parcalar.push({ input: k.g, left: 0, top: y })
        y += g.h
      } else {
        // Önceki bölümle aradaki boşluk da çekilir
        const bos = once && !once.sabit ? Math.max(0, Math.round(g.ust - once.ust - once.h)) : 0
        let a = Math.round(g.ust) - bos
        const son = Math.round(g.ust) + g.h
        while (a < son) {
          await git(s, a - (y > 0 ? 120 : 0), 350)
          await gizle(s, y > 0)
          const t = a - (await s.evaluate(() => scrollY))
          if (H - Math.round(t) < 1) break // sayfanın sonu (yarım piksel farkı)
          const k = await kes(s, t, Math.min(son - a, y > 0 ? 640 : H))
          parcalar.push({ input: k.g, left: 0, top: y })
          a += k.boy
          y += k.boy
        }
      }
      once = g
    }
  return sharp({ create: { width: W, height: y, channels: 3, background: '#fff' } })
    .composite(parcalar)
    .png()
    .toBuffer()
}
// Telefon ekranı: gruplardaki kaydırma ve dokunuşlar yapılır, tek kare çekilir
async function tek(s, p) {
  for (const b of p.gruplar) {
    if (b.gizli) continue
    if (b.y !== undefined) await git(s, b.y, b.bekle)
    if (b.once) {
      await s.evaluate(b.once)
      await s.waitForTimeout(b.bekle || 500)
    }
  }
  return s.screenshot()
}

await Promise.all(
  (tur === 'web' ? WEB : MOBIL)
    .filter(p => !sec.length || sec.includes(p.ad))
    .map(async (p, i) => {
      await new Promise(r => setTimeout(r, i * 250))
      const t = await ac2({ w: W, h: H, dpr: 1 }),
        { s } = t
      try {
        await hazir(s, p.url)
        if (p.sahne) await s.waitForFunction('window.ev?.icHazir', null, { timeout: 90000 })
        await gezdir(s)
        if (p.bekle) await s.waitForFunction(p.bekle, null, { timeout: 20000 })
        await s.waitForTimeout(400)
        const site = await (tur !== 'web' ? tek : p.ad === 'anasayfa' ? uzun : tamBoy)(s, p),
          psd = sharp(`${D}/${p.dosya}.jpg`),
          m = await psd.metadata(),
          n = await sharp(site).metadata(),
          h = Math.min(m.height, n.height),
          al = g => sharp(g).extract({ left: 0, top: 0, width: W, height: h }).removeAlpha().raw().toBuffer(),
          a = await al(`${D}/${p.dosya}.jpg`),
          b = await al(site)
        let top = 0,
          buyuk = 0
        for (let j = 0; j < a.length; j += 3) {
          const f = (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2])) / 3
          top += f
          if (f > 40) buyuk++
        }
        const N = a.length / 3
        await sharp(site).jpeg({ quality: 88 }).toFile(`${K}site-${p.dosya}.jpg`)
        console.log(
          p.ad.padEnd(14),
          `PSD ${m.width}×${m.height}  site ${n.width}×${n.height}`.padEnd(40),
          `ortalama fark ${((top / N / 255) * 100).toFixed(2)} %, belirgin ${((buyuk / N) * 100).toFixed(2)} %`
        )
      } catch (e) {
        console.log('HATA', p.ad, e.stack.slice(0, 500))
      } finally {
        await t.t.close()
      }
    })
)
process.exit(0)
