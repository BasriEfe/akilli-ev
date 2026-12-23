// Test aracı: gerçek Chrome'da sayfayı açar, verilen adımları çalıştırır, ekran görüntüsü alır
import { chromium } from 'playwright-core'
export async function ac({ w = 1440, h = 900, dpr = 1, dokun = false, ...ek } = {}) {
  const t = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
  })
  const b = await t.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr,
      hasTouch: dokun,
      isMobile: dokun,
      ...ek
    }),
    s = await b.newPage(),
    hata = []
  s.on('console', m => ['error', 'warning'].includes(m.type()) && hata.push(m.type() + ': ' + m.text().slice(0, 900)))
  s.on('pageerror', e => hata.push('HATA ' + e.stack?.slice(0, 600)))
  s.on('requestfailed', r => hata.push('AĞ ' + r.url()))
  return { t, b, s, hata }
}
