// Siteden katman bilgisini çıkarır: node scripts/photoshop/uret.mjs <çıktı> web|mobil|stil|moodboard [sayfa adı …]
import { writeFileSync } from 'node:fs'
import { ac2, hazir, gezdir, bolum, sayfa, ekran, say, svgYap, klasor, kayitAc, kayitYaz, dosyaAdi } from './cikar.mjs'
import { WEB, MENU, MOBIL, STIL, MOODBOARD } from './sayfalar.mjs'
const [, , C, tur = 'web', ...sec] = process.argv,
  K = klasor(C + '/kaynak/'),
  KAYIT = C + '/bilesenler.json'
kayitAc(KAYIT)
const TUR = {
  web: { liste: WEB, w: 1440, h: 900, menu: MENU },
  mobil: { liste: MOBIL, w: 390, h: 844 },
  stil: { liste: STIL, w: 1440, h: 900 },
  moodboard: { liste: MOODBOARD, w: 1920, h: 1340 }
}[tur]
await Promise.all(
  TUR.liste
    .filter(p => !sec.length || sec.includes(p.ad))
    .map(async (p, i) => {
      await new Promise(r => setTimeout(r, i * 250))
      const t = await ac2({ w: TUR.w, h: TUR.h }),
        { s } = t
      try {
        await hazir(s, p.url)
        if (p.sahne) await s.waitForFunction('window.ev?.icHazir', null, { timeout: 90000 })
        await gezdir(s)
        if (p.bekle) await s.waitForFunction(p.bekle, null, { timeout: 20000 })
        if (p.once) await s.evaluate(p.once)
        await s.waitForTimeout(400)
        let d
        if (p.gruplar) d = await ekran(s, K, p, TUR.w, TUR.h)
        else {
          const menu = TUR.menu && (await bolum(s, K, TUR.menu))
          for (const k of ['ust', 'kapUst', 'kapAlt', 'sabit', 'h']) delete menu?.[k]
          d = await sayfa(s, K, p, menu, TUR.w)
        }
        writeFileSync(`${C}/${tur}-${dosyaAdi(p.ad)}.json`, JSON.stringify(svgYap(d, K)))
        console.log(
          p.ad.padEnd(12),
          d.h + ' px',
          d.c.length + ' grup',
          d.c.reduce((a, g) => a + say(g), 0) + ' katman',
          t.hata.length ? t.hata.slice(0, 2) : ''
        )
        const u = await s.evaluate(() => window.__uyari || [])
        if (u.length) console.log('   uyarı:', u.join(' | '))
      } catch (e) {
        console.log('HATA', p.ad, e.stack.slice(0, 700))
      } finally {
        await t.t.close()
      }
    })
)
kayitYaz(KAYIT)
