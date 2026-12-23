// Photoshop tasarımında akıllı nesne olarak kullanılan gerçek ekranları siteden alır ("npm run dev" açık olmalı)
import { ac } from './cek.mjs'
const K = 'photoshop/kaynak',
  U = 'http://localhost:5173'
const ana = async (w, h) => {
  const { t, s } = await ac({ w, h, dpr: 1 })
  await s.addInitScript(() => sessionStorage.setItem('ozd-giris', '1'))
  await s.goto(U)
  await s.waitForFunction('window.ev?.icHazir && document.documentElement.classList.contains("sahnede")', null, {
    timeout: 90000
  })
  await s.waitForTimeout(2600)
  if (w === 1440) await s.screenshot({ path: `${K}/site-ana.png` })
  await s.addStyleTag({ content: 'body>*:not(main),#sahne>*:not(.ev-kap){display:none!important}' })
  await s.waitForTimeout(300)
  await s.screenshot({ path: `${K}/sahne-${w}.png` })
  await t.close()
}
const uyg = async () => {
  const { t, b } = await ac({ w: 390, h: 844, dpr: 2, dokun: true })
  await b.addInitScript(() => localStorage.setItem('ozd-gece', '0'))
  await Promise.all(
    [
      ['kilit', 'kilit'],
      ['ev', 'ev'],
      ['kahve', 'cihaz/kahve'],
      ['odalar', 'odalar'],
      ['guvenlik', 'guvenlik'],
      ['enerji', 'enerji']
    ].map(async ([ad, y]) => {
      const s = await b.newPage()
      await s.clock.setFixedTime(new Date('2026-12-19T09:41:00'))
      await s.goto(`${U}/app.html#/${y}`)
      await s.waitForFunction('document.documentElement.classList.contains("hazir")')
      await s.addStyleTag({
        content:
          '.asistan-btn{display:none!important}.tel-ekran{--tz:44px!important}.u-durum{position:absolute;inset:0 0 auto;height:50px;display:flex!important;justify-content:space-between;align-items:center;padding:.4rem 1.8rem 0;font-weight:600;z-index:8}.u-durum span{display:flex;gap:.3rem}'
      })
      await s.waitForTimeout(1800)
      await s.screenshot({ path: `${K}/ekran-${ad}.png` })
    })
  )
  await t.close()
}
if (process.argv[2] === 'uyg') await uyg()
else {
  await Promise.all([ana(1440, 900), uyg()])
  await Promise.all([ana(768, 1024), ana(390, 844)])
}
process.exit(0)
