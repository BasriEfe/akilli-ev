// Sitedeki ürün, oda ve sahne görsellerini kendi 3D sahnemizden üretir. Önce "npm run dev" açık olmalı.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { ac } from './cek.mjs'
const K = 'public/img'; mkdirSync(K + '/cihaz', { recursive: true })
const { t, s, hata } = await ac({ w: 1200, h: 900 }), ne = process.argv[2] || 'hepsi'
await s.goto('http://localhost:5173/#oda=salon'); await s.waitForFunction('window.ev?.icHazir&&ev.oda&&!ev.gecisK', null, { timeout: 90000 })
await s.addStyleTag({ content: 'body>*:not(main),#sahne>*:not(canvas){display:none!important}' })
const bek = n => s.evaluate(n => new Promise(r => { let i = 0; const f = () => (++i > n ? r() : requestAnimationFrame(f)); f() }), n)
const kaydet = async (ad, g = 1200, q = 80) => sharp(await s.screenshot()).resize(g).webp({ quality: q }).toFile(`${K}/${ad}.webp`)
if (ne !== 'cihaz') {
  const M = '/src/js/core/store.js'
  await s.evaluate(async M => { const m = await import(M); m.sifirla(); ev.hizli = true; ev.enKalite = ev.kalite = 1 }, M)
  for (const o of ['salon', 'mutfak', 'yatak', 'cocuk', 'calisma', 'banyo1', 'banyo2', 'balkon', 'koridor']) { await s.evaluate(o => ev.odayaGir(o), o); await bek(70); await kaydet('oda-' + o) }
  await s.evaluate(async () => { document.body.style.overflow = ''; await ev.kusaDon(); ev.p = ev.ph = 1 })
  for (const m of ['sabah', 'film', 'cikis', 'uyku', 'misafir', 'tatil']) { await s.evaluate(async ([M, m]) => { const k = await import(M); k.sifirla(); k.genelAyarla({ gece: m === 'misafir' || m === 'film' || m === 'uyku' }); k.modUygula(m); ev.dunya.ayarla({ gece: k.genel.gece, hava: 'gunesli' }, true) }, [M, m]); await bek(150); await kaydet('mod-' + m) }
  for (const [ad, g] of [['gun', 0], ['gece', 1]]) { await s.evaluate(async ([M, g]) => { const k = await import(M); k.sifirla(); k.genelAyarla({ gece: !!g }); ev.dunya.ayarla({ gece: !!g, hava: 'gunesli' }, true); ev.p = ev.ph = 0 }, [M, g]); await bek(40); await kaydet('kule-' + ad, 1200, 82) }
  await s.evaluate(async M => { const k = await import(M); k.sifirla(); k.genelAyarla({ gece: false }) }, M)
}
if (ne !== 'sahne') {
  await s.setViewportSize({ width: 720, height: 720 })
  await s.evaluate(async () => { ev.durdur = true; ev.ayar(); const { CihazSahne } = await import('/src/js/three/cihazsahne.js'); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:999;display:block!important'; document.querySelector('main').append(d); window.cs = new CihazSahne(d); const { CIHAZLAR } = await import('/src/js/core/devices.js'); window.liste = CIHAZLAR.map(c => c.id); const st = await import('/src/js/core/store.js'); for (const c of CIHAZLAR) if ('on' in c.durum) st.ayarla(c.id, { on: true }) })
  for (const id of await s.evaluate('liste')) { const b = await s.evaluate(async id => { await cs.cek(id); cs.zz = cs.z = (cs.z || 1) * .92; cs.kare(2000); return cs.tuval.toDataURL('image/png') }, id); await sharp(Buffer.from(b.split(',')[1], 'base64')).resize(440).webp({ quality: 82, alphaQuality: 90 }).toFile(`${K}/cihaz/${id}.webp`) }
}
console.log([...new Set(hata)].slice(0, 6).join('\n')); await t.close()
