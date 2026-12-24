// Uygulama sayfasının telefon görselleri: uygulamanın kendi ekranları gündüz ve gece çekilir ("npm run dev" açık olmalı)
// Çalıştır: node scripts/uygulama-ekran.mjs  → public/img/uyg/
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { ac } from './cek.mjs'

const EKRAN = {
  ev: 'ev',
  akis: 'takip/akis',
  guvenlik: 'takip/guvenlik',
  enerji: 'takip/enerji',
  cihazlar: 'cihazlar',
  otomasyon: 'otomasyon'
}
mkdirSync('public/img/uyg', { recursive: true })
const { t } = await ac()
await Promise.all(
  [false, true].map(async gece => {
    // Gündüz ve gecenin saati ayrı, bu yüzden iki ayrı tarayıcı oturumu
    const b = await t.newContext({
      viewport: { width: 390, height: 760 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true
    })
    for (const [ad, yol] of Object.entries(EKRAN)) {
      const s = await b.newPage()
      await s.clock.setFixedTime(new Date(gece ? '2026-12-29T21:41:00' : '2026-12-29T09:41:00'))
      await s.addInitScript(g => {
        localStorage.setItem('ozd-aksam', g ? '1' : '0')
        localStorage.setItem('ozd-oto-gece', '0')
        localStorage.setItem('ozd-plan-gordu', '1')
      }, gece)
      await s.goto(`http://localhost:5173/app.html#/${yol}`)
      await s.waitForFunction('document.documentElement.classList.contains("hazir")')
      await s.addStyleTag({ content: '.asistan-btn{display:none!important}' })
      await s.waitForTimeout(2600)
      await sharp(await s.screenshot())
        .webp({ quality: 82 })
        .toFile(`public/img/uyg/${ad}${gece ? '-gece' : ''}.webp`)
      await s.close()
    }
  })
)
await t.close()
console.log('tamam')
