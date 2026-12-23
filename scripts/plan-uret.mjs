// Uygulamadaki canlı ev planını ve güvenlik kamerası karelerini kendi 3D sahnemizden üretir.
// Önce "npm run dev" açık olmalı. Kullanım: node scripts/plan-uret.mjs [plan|kamera]
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { ac } from './cek.mjs'

let planYaz // plan.js en sonda yazılır: geliştirme sunucusu dosya değişince sayfayı yeniler
const is = process.argv[2] || 'hepsi',
  K = 'public/img/plan',
  KAM = 'public/img/kamera',
  W = 1800,
  H = 1240
mkdirSync(K, { recursive: true })
mkdirSync(KAM, { recursive: true })
const { t, s, hata } = await ac({ w: W, h: H })
// Giriş canlandırması ve otomasyonlar kapalı: çekim sırasında evin durumu kendi kendine değişmesin
await s.addInitScript(() => {
  sessionStorage.setItem('ozd-giris', '1')
  localStorage.setItem('ozd-kural', '["yagmur","film","gece","kapi","cikis","nem"]')
})
await s.goto('http://localhost:5173/')
await s.waitForFunction('window.ev?.icHazir', null, { timeout: 90000 })
await s.addStyleTag({
  content:
    'body>*:not(main),#sahne>*:not(.ev-kap),#deneyim>*:not(#sahne){display:none!important}.ev-kap{transform:none!important;clip-path:none!important}'
})
const bekle = n =>
  s.evaluate(
    n =>
      new Promise(r => {
        let i = 0
        const f = () => (++i > n ? r() : requestAnimationFrame(f))
        f()
      }),
    n
  )
await s.evaluate(async () => {
  window.k = await import('/src/js/core/store.js')
  window.C = (await import('/src/js/core/devices.js')).CIHAZLAR
  window.O = (await import('/src/js/core/devices.js')).ODALAR
  ev.hizli = true
  ev.enKalite = ev.kalite = 1
  ev.uyarla = () => {}
  ev.p = ev.ph = 1
  ev.boyut()
  window.eskiPoz = ev.poz
  const ic = new Set()
  ev.daire.kok.traverse(n => ic.add(n))
  const dis = []
  ev.sahne.traverse(n => {
    if (!ic.has(n) && (n.isMesh || n.isPoints || n.isSprite || n.isLine)) dis.push(n)
  })
  window.disGizle = v =>
    dis.forEach(n => {
      n.visible = !v
    })
  window.isiklar = (gece, yan) => {
    k.sifirla()
    k.genelAyarla({ gece })
    for (const c of C) if (/isik/.test(c.tur)) k.ayarla(c.id, { on: yan, bri: 88, renk: '#ffd9a8' })
    if (!yan)
      for (const id of ['tv', 'somine', 'ayna1', 'ayna2', 'pc', 'soundbar'])
        if (k.durum[id] && 'on' in k.durum[id]) k.ayarla(id, { on: false })
    k.ayarla('tente', { acik: 0 })
    k.ayarla('robot', { on: false })
    ev.dunya.ayarla({ gece, hava: 'gunesli' }, true)
  }
})

if (is !== 'kamera') {
  // Uzaktan ve neredeyse tepeden bakan kamera: odalar birbirini örtmez
  await s.evaluate(() => {
    ev.poz = () => {
      const c = ev.kam,
        f = (15 * Math.PI) / 360,
        a = 0.32,
        u = 28.4 / 2 / Math.tan(f) / ev.en
      c.position.set(0, u * Math.cos(a), u * Math.sin(a) - 0.35)
      c.up.set(0, 1, 0)
      c.lookAt(0, 0, -0.35)
      c.fov = 15
      c.near = 5
      c.far = 400
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
    }
  })
  // Maske: yalnızca daire beyaz çizilir, geri kalan saydam olur
  await s.evaluate(() => {
    isiklar(false, false)
    disGizle(true)
  })
  await bekle(90)
  const maske = Buffer.from(
    (
      await s.evaluate(() => {
        const r = ev.cizici,
          T = ev.kam
        disGizle(true)
        const m = ev.daire.cati.material.clone()
        m.colorWrite = m.depthWrite = true
        m.color.set('#fff')
        const eski = ev.sahne.overrideMaterial,
          bg = ev.sahne.background
        ev.sahne.background = null
        ev.sahne.overrideMaterial = m
        r.setRenderTarget(null)
        r.setClearColor(0, 1)
        r.clear()
        r.render(ev.sahne, T)
        const g = r.getContext(),
          w = g.drawingBufferWidth,
          h = g.drawingBufferHeight,
          p = new Uint8Array(w * h * 4)
        g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, p)
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const x = c.getContext('2d'),
          d = x.createImageData(w, h)
        for (let y = 0; y < h; y++)
          for (let i = 0; i < w; i++) {
            const a = ((h - 1 - y) * w + i) * 4,
              q = (y * w + i) * 4
            d.data[q] = d.data[q + 1] = d.data[q + 2] = p[a]
            d.data[q + 3] = 255
          }
        x.putImageData(d, 0, 0)
        const u = c.toDataURL('image/png')
        ev.sahne.overrideMaterial = eski
        ev.sahne.background = bg
        return u
      })
    ).split(',')[1],
    'base64'
  )
  const alfa = await sharp(maske).resize(W, H).extractChannel(0).blur(0.6).toBuffer()
  const { data: ham, info } = await sharp(alfa).raw().toBuffer({ resolveWithObject: true }),
    data = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) data[i] = ham[i * info.channels]
  let x0 = W,
    x1 = 0,
    y0 = H,
    y1 = 0
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (data[y * W + x] > 90) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
  const kes = { left: Math.max(0, x0 - 4), top: Math.max(0, y0 - 4) }
  kes.width = Math.min(W, x1 + 5) - kes.left
  kes.height = Math.min(H, y1 + 5) - kes.top
  console.log('sınır', x0, x1, y0, y1)
  for (const [ad, gece, yan] of [
    ['gun', false, false],
    ['gun-isik', false, true],
    ['gece', true, false],
    ['gece-isik', true, true]
  ]) {
    await s.evaluate(([g, y]) => isiklar(g, y), [gece, yan])
    await bekle(100)
    await s.evaluate(() => disGizle(true))
    await bekle(4)
    const renk = await sharp(await s.screenshot())
      .removeAlpha()
      .toBuffer()
    const birlesik = await sharp(renk)
      .joinChannel(data, { raw: { width: W, height: H, channels: 1 } })
      .png()
      .toBuffer()
    await sharp(birlesik).extract(kes).resize(1400).webp({ quality: 80, alphaQuality: 85 }).toFile(`${K}/${ad}.webp`)
    await sharp(birlesik).extract(kes).resize(800).webp({ quality: 80, alphaQuality: 85 }).toFile(`${K}/${ad}-800.webp`)
  }
  // Odaların plan üstündeki köşeleri (yüzde): duvar üstünden hesaplanır
  const kose = await s.evaluate(() => {
    const V = ev.kam.position.constructor,
      h = 2.95,
      y = (x, z) => {
        const q = new V(x, h, z).project(ev.kam)
        return [((q.x + 1) / 2) * ev.w, ((1 - q.y) / 2) * ev.h]
      }
    return Object.fromEntries(
      Object.entries(O).map(
        ([
          o,
          {
            kutu: [a, b, c, d]
          }
        ]) => [o, [y(a, c), y(b, c), y(b, d), y(a, d)]]
      )
    )
  })
  const oran = (kes.width / kes.height).toFixed(4),
    yuzde = Object.entries(kose)
      .map(
        ([o, l]) =>
          `  ${o}: [${l.map(([x, y]) => `[${(((x - kes.left) / kes.width) * 100).toFixed(2)}, ${(((y - kes.top) / kes.height) * 100).toFixed(2)}]`).join(', ')}]`
      )
      .join(',\n')
  planYaz = `// scripts/plan-uret.mjs üretir: odaların plan görseli üstündeki köşeleri (yüzde olarak)\nexport const PLAN_ORAN = ${oran}\nexport const PLAN = {\n${yuzde}\n}\n`
  console.log('oran', oran)
}

if (is !== 'plan') {
  await s.setViewportSize({ width: 1280, height: 800 })
  // Kamera yeri, baktığı nokta, görüş açısı. Gece karesi kızılötesi gibi gri çekilir
  const KARE = {
    kapi: ['koridor', [8.2, 1.95, 1.45], [11, 1.1, 2.6], 86],
    koridor: ['koridor', [7.5, 2.66, 2.15], [-4, 0.1, 1.95], 68],
    cocuk: ['cocuk', [0.35, 2.7, 3.3], [4.9, 0.3, 6.6], 84]
  }
  for (const [ad, [oda, yer, bak, aci]] of Object.entries(KARE))
    for (const gece of [false, true]) {
      await s.evaluate(
        async ([oda, yer, bak, aci, gece]) => {
          disGizle(false)
          ev.poz = eskiPoz
          if (ev.oda) await ev.kusaDon()
          isiklar(gece, gece || oda === 'koridor')
          await ev.odayaGir(oda)
          ev.poz = () => {
            const c = ev.kam
            c.position.set(...yer)
            c.up.set(0, 1, 0)
            c.lookAt(...bak)
            c.fov = aci
            c.near = 0.05
            c.far = 9000
            c.updateProjectionMatrix()
            c.updateMatrixWorld()
          }
        },
        [oda, yer, bak, aci, gece]
      )
      await bekle(90)
      let g = sharp(await s.screenshot()).resize(960)
      if (gece) g = g.greyscale().linear(0.66, 4).tint('#cfe0d8')
      await g.webp({ quality: 74 }).toFile(`${KAM}/${ad}-${gece ? 'gece' : 'gun'}.webp`)
    }
}
console.log(
  [...new Set(hata)]
    .filter(h => !/woff|\.vite/.test(h))
    .slice(0, 5)
    .join('\n') || 'tamam'
)
await t.close()
if (planYaz) writeFileSync('src/js/core/plan.js', planYaz)
