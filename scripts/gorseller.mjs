// Sitedeki ürün, oda ve sahne görsellerini kendi 3D sahnemizden üretir. Önce "npm run dev" açık olmalı.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { ac } from './cek.mjs'
const K = 'public/img'
mkdirSync(K + '/cihaz', { recursive: true })
const { t, s, hata } = await ac({ w: 1200, h: 900 }),
  ne = process.argv[2] || 'hepsi'
// Otomasyonlar kapalı: çekim sırasında evin durumu kendi kendine değişmesin
await s.addInitScript(() => {
  sessionStorage.setItem('ozd-giris', '1')
  localStorage.setItem('ozd-kural', '["yagmur","film","gece","gunduz","kapi","cikis","nem"]')
})
await s.goto('http://localhost:5173/#oda=salon')
await s.waitForFunction('window.ev?.icHazir&&ev.oda&&!ev.gecisK', null, { timeout: 90000 })
await s.addStyleTag({ content: 'body>*:not(main),#sahne>*:not(.ev-kap){display:none!important}' })
const bek = n =>
  s.evaluate(
    n =>
      new Promise(r => {
        let i = 0
        const f = () => (++i > n ? r() : requestAnimationFrame(f))
        f()
      }),
    n
  )
const kaydet = async (ad, g = 1200, q = 80) =>
  sharp(await s.screenshot())
    .resize(g)
    .webp({ quality: q })
    .toFile(`${K}/${ad}.webp`)
if (ne === 'gun') {
  // Ana sayfadaki "evde bir gün" bölümü: her sahne kendi odasından, yatay ve dikey ekran için ayrı çekilir
  mkdirSync(K + '/gun', { recursive: true })
  const GUN = [
      ['sabah', 'mutfak', 0],
      ['cikis', 'koridor', 0],
      ['misafir', 'balkon', 1],
      ['film', 'salon', 1],
      ['uyku', 'yatak', 1],
      ['tatil', 'calisma', 0],
      ...(process.argv[3] === 'dik' ? [] : [['sabah', 'balkon', 0, 'balkon-genis']])
    ],
    dik = process.argv[3] === 'dik'
  await s.setViewportSize(dik ? { width: 1080, height: 1920 } : { width: 1920, height: 1200 })
  for (const [m, oda, gece, ad] of GUN) {
    await s.evaluate(
      async ([m, oda, gece]) => {
        const k = await import('/src/js/core/store.js')
        ev.hizli = true
        ev.enKalite = ev.kalite = 1
        ev.uyarla = () => {}
        k.sifirla()
        k.genelAyarla({ gece: !!gece })
        k.modUygula(m)
        k.genelAyarla({ gece: !!gece })
        ev.dunya.ayarla({ gece: !!gece, hava: 'gunesli' }, true)
        await ev.odayaGir(oda)
      },
      [m, oda, gece]
    )
    await bek(100)
    await s.evaluate(() => ev.sonda(ev.oda))
    await bek(24)
    let g = sharp(await s.screenshot()).resize(dik ? 900 : 1920)
    if (m === 'uyku') g = g.linear(1.5, 6)
    if (m === 'cikis') g = g.modulate({ saturation: 1.3 }).linear([1.24, 1.19, 1.11], [2, 1, 0])
    await g.webp({ quality: 76 }).toFile(`${K}/${ad || 'gun/' + m + (dik ? '-dik' : '')}.webp`)
  }
} else if (ne === 'asama') {
  // Tasarım sayfası: aynı kare üç aşamada. Tel kafes, tek renk kil modeli ve ışık, malzemelerle bitmiş hâli
  mkdirSync(K + '/asama', { recursive: true })
  await s.setViewportSize({ width: 1440, height: 900 })
  await s.evaluate(async () => {
    const k = await import('/src/js/core/store.js')
    k.sifirla()
    ev.hizli = true
    ev.enKalite = ev.kalite = 1
    ev.uyarla = () => {}
    ev.dunya.ayarla({ gece: false, hava: 'gunesli' }, true)
    if (ev.oda !== 'salon') await ev.odayaGir('salon')
  })
  await bek(90)
  await s.evaluate(() => ev.sonda('salon'))
  await bek(24)
  await kaydet('asama/son', 1440, 80)
  // Camlar ve dış dünya gizlenir: yalnızca evin kendi geometrisi kalır
  await s.evaluate(async () => {
    const ic = new Set(),
      tur = {}
    ev.daire.kok.traverse(n => {
      ic.add(n)
      if (n.material?.type) tur[n.material.type] ??= n.material.constructor
    })
    const Kil = tur.MeshStandardMaterial,
      Duz = tur.MeshBasicMaterial,
      Renk = ev.daire.kok.children.find(n => n.isMesh)?.material.color.constructor || new Kil().color.constructor
    ev.sahne.traverse(n => {
      if (
        (!ic.has(n) && (n.isMesh || n.isPoints || n.isSprite || n.isLine)) ||
        (ic.has(n) && (n.isPoints || n.isSprite || n.material?.transparent))
      )
        n.visible = false
    })
    window.kil = new Kil({ color: '#cfc6b6', roughness: 0.96, side: 2 })
    window.kagit = new Duz({
      color: '#fbf6ec',
      side: 2,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    })
    window.tel = new Duz({ color: '#1a2c47', wireframe: true, transparent: true, opacity: 0.3 })
    ev.sahne.background = new Renk('#e9eef2')
    ev.sahne.overrideMaterial = kil
    ev.kirli = true
  })
  await bek(40)
  await kaydet('asama/kil', 1440, 80)
  const png = await s.evaluate(() => {
    ev.durdur = true
    ev.ayar()
    const r = ev.cizici,
      sh = r.shadowMap.enabled
    ev.sahne.background = null
    r.setRenderTarget(null)
    r.setClearColor(0xfbf6ec, 1)
    r.autoClear = false
    r.clear()
    ev.sahne.overrideMaterial = kagit
    r.render(ev.sahne, ev.kam)
    ev.sahne.overrideMaterial = tel
    r.render(ev.sahne, ev.kam)
    return r.domElement.toDataURL('image/png')
  })
  await sharp(Buffer.from(png.split(',')[1], 'base64'))
    .resize(1440)
    .webp({ quality: 82 })
    .toFile(`${K}/asama/tel.webp`)
} else if (ne === 'zaman') {
  // Enerji sayfasının gökyüzü: aynı kare gündüzden geceye altı ışıkta çekilir (kuş ve tekneler durur ki kareler üst üste binsin)
  mkdirSync(K + '/zaman', { recursive: true })
  const dik = process.argv[3] === 'dik'
  await s.goto('http://localhost:5173/enerji.html')
  await s.goto('http://localhost:5173/')
  await s.waitForFunction('window.ev?.icHazir', null, { timeout: 90000 })
  await s.addStyleTag({ content: 'body>*:not(main),#sahne>*:not(.ev-kap){display:none!important}' })
  await s.setViewportSize(dik ? { width: 1080, height: 1920 } : { width: 2600, height: 1080 })
  await s.evaluate(() => {
    const d = ev.dunya,
      g = d.guncelle
    ev.hizli = true
    ev.enKalite = ev.kalite = 1
    ev.uyarla = () => {}
    ev.p = ev.ph = 0
    d.guncelle = function (dt, k) {
      g.call(this, 0, k)
    }
    ev.sahne.traverse(o => {
      if (o.name === 'kuslar') o.visible = false
    })
  })
  await bek(60)
  for (const [i, e] of [0, 0.2, 0.45, 0.7, 0.85, 1].entries()) {
    await s.evaluate(e => {
      const d = ev.dunya
      d.hedef.gece = d.evre = e
      d.isikla()
      d.yonle()
      d.degisti = true
      ev.kirli = true
    }, e)
    await bek(30)
    let g = sharp(await s.screenshot())
    if (!dik) g = g.extract({ left: 33, top: 0, width: 1920, height: 1080 })
    if (i === 2 || i === 3) g = g.modulate({ saturation: 1.35 }).linear([1.1, 1.03, 0.98], [0, 0, 0])
    await g
      .resize(dik ? 860 : 1920)
      .webp({ quality: 74 })
      .toFile(`${K}/zaman/${i}${dik ? '-dik' : ''}.webp`)
  }
  // Ön plan maskesi: gök kubbe gizlenip arka plan bir beyaz bir siyah çizilir, fark gökyüzüdür. Güneş dağların ve kulenin arkasından geçer
  const kare = async renk => {
    await s.evaluate(r => {
      ev.dunya.kubbe.visible = false
      ev.dunya.guncelle = () => {}
      ev.cizici.setClearColor(r, 1)
      ev.kirli = true
    }, renk)
    await bek(30)
    let g = sharp(await s.screenshot())
    if (!dik) g = g.extract({ left: 33, top: 0, width: 1920, height: 1080 })
    return g
      .resize(dik ? 540 : 1280)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true })
  }
  const a = await kare(0xffffff),
    b = await kare(0x000000),
    n = a.info.width * a.info.height,
    alfa = Buffer.alloc(n * 4)
  for (let i = 0; i < n; i++)
    alfa[i * 4 + 3] = Math.min(
      255,
      Math.max(0, (190 - a.data[i * a.info.channels] + b.data[i * b.info.channels]) * 2.6)
    )
  await sharp(alfa, { raw: { width: a.info.width, height: a.info.height, channels: 4 } })
    .webp({ quality: 40, alphaQuality: 60 })
    .toFile(`${K}/zaman/on${dik ? '-dik' : ''}.webp`)
} else if (ne !== 'cihaz') {
  const M = '/src/js/core/store.js',
    hep = ne === 'hepsi'
  await s.evaluate(async M => {
    const m = await import(M)
    m.sifirla()
    ev.hizli = true
    ev.enKalite = ev.kalite = 1
    ev.uyarla = () => {}
  }, M)
  // Odalar: gündüz ve gece ayrı çekilir (node scripts/gorseller.mjs oda gunduz|gece)
  if (hep || ne === 'oda')
    for (const g of [0, 1]) {
      if (process.argv[3] && (process.argv[3] === 'gece') !== !!g) continue
      for (const o of ['salon', 'mutfak', 'yatak', 'cocuk', 'calisma', 'banyo1', 'banyo2', 'balkon', 'koridor']) {
        await s.evaluate(
          async ([M, o, g]) => {
            const k = await import(M)
            k.sifirla()
            k.genelAyarla({ gece: !!g })
            for (const l of ['salon', 'mutfak', 'yatak', 'cocuk', 'calisma', 'banyo1', 'banyo2', 'koridor'])
              k.ayarla('isik-' + l, { on: true, bri: 78 })
            ev.dunya.ayarla({ gece: !!g, hava: 'gunesli' }, true)
            await ev.odayaGir(o)
          },
          [M, o, g]
        )
        await bek(80)
        await s.evaluate(() => ev.sonda(ev.oda))
        await bek(24)
        let r = sharp(await s.screenshot())
        if (o === 'koridor' && !g) r = r.modulate({ saturation: 1.3 }).linear([1.24, 1.19, 1.11], [2, 1, 0])
        await r
          .resize(1200)
          .webp({ quality: 78 })
          .toFile(`${K}/oda-${o}${g ? '-gece' : ''}.webp`)
      }
    }
  if (hep || ne === 'mod') {
    await s.evaluate(async () => {
      document.body.style.overflow = ''
      await ev.kusaDon()
      ev.p = ev.ph = 1
    })
    for (const m of ['sabah', 'film', 'cikis', 'uyku', 'misafir', 'tatil']) {
      await s.evaluate(
        async ([M, m]) => {
          const k = await import(M)
          k.sifirla()
          k.genelAyarla({ gece: m === 'misafir' || m === 'film' || m === 'uyku' })
          k.modUygula(m)
          ev.dunya.ayarla({ gece: k.genel.gece, hava: 'gunesli' }, true)
        },
        [M, m]
      )
      await bek(150)
      await kaydet('mod-' + m)
    }
  }
  if (hep || ne === 'kule') {
    await s.evaluate(async () => {
      document.body.style.overflow = ''
      await ev.kusaDon()
    })
    await s.setViewportSize({ width: 1920, height: 1200 })
    for (const [ad, g] of [
      ['gun', 0],
      ['gece', 1]
    ]) {
      await s.evaluate(
        async ([M, g]) => {
          const k = await import(M)
          k.sifirla()
          k.genelAyarla({ gece: !!g })
          ev.dunya.ayarla({ gece: !!g, hava: 'gunesli' }, true)
          // Tepesinde gökyüzü kalan sabit kadraj
          ev.poz = () => {
            const c = ev.kam
            ev.p = ev.ph = 0
            c.position.set(30, -72, 212)
            c.fov = 45
            c.lookAt(0, -17, 0)
            c.updateProjectionMatrix()
            c.updateMatrixWorld()
          }
        },
        [M, g]
      )
      await bek(60)
      await kaydet('kule-' + ad, 1920, 78)
    }
  }
  await s.evaluate(async M => {
    const k = await import(M)
    k.sifirla()
    k.genelAyarla({ gece: false })
  }, M)
}
if (ne === 'hepsi' || ne === 'cihaz') {
  await s.setViewportSize({ width: 720, height: 720 })
  await s.evaluate(async () => {
    ev.durdur = true
    ev.ayar()
    const { CihazSahne } = await import('/src/js/three/cihazsahne.js')
    const d = document.createElement('div')
    d.style.cssText = 'position:fixed;inset:0;z-index:999;display:block!important'
    document.querySelector('main').append(d)
    window.cs = new CihazSahne(d)
    const { CIHAZLAR } = await import('/src/js/core/devices.js')
    window.liste = CIHAZLAR.map(c => c.id)
    const st = await import('/src/js/core/store.js')
    for (const c of CIHAZLAR) if ('on' in c.durum) st.ayarla(c.id, { on: c.id !== 'robot' })
  })
  // node scripts/gorseller.mjs cihaz robot,priz yalnızca bu ikisini çeker
  const sec = process.argv[3]?.split(',')
  for (const id of await s.evaluate('liste')) {
    if (sec && !sec.includes(id)) continue
    const b = await s.evaluate(async id => {
      await cs.cek(id)
      cs.zz = cs.z = (cs.z || 1) * 0.92
      cs.kare(2000)
      return cs.tuval.toDataURL('image/png')
    }, id)
    await sharp(Buffer.from(b.split(',')[1], 'base64'))
      .resize(440)
      .webp({ quality: 82, alphaQuality: 90 })
      .toFile(`${K}/cihaz/${id}.webp`)
  }
}
console.log([...new Set(hata)].slice(0, 6).join('\n'))
await t.close()
