// Photoshop çıktılarını siteye uygun WebP dosyalarına çevirir
import sharp from 'sharp'
const c = (g, o, w) =>
  sharp(`photoshop/${g}.png`).resize(w).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/photoshop/${o}.webp`)
await Promise.all([
  ...['web-eskiz', 'web-masaustu', 'web-masaustu-izgara', 'web-tablet', 'web-mobil'].map(a => c('cikti-' + a, a, 1440)),
  c('kaynak/site-ana', 'site-ana', 1440),
  c('cikti-mockup-uygulama', 'mockup-uygulama', 1600),
  c('cikti-mockup-uygulama-2', 'mockup-uygulama-2', 1600)
])
