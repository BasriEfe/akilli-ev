// Paylaşım görselleri (Open Graph, 1200x630): her sayfa için sitenin kendi görselleriyle kemer pencereli bir kart
// "npm run dev" açıkken çalıştır: node scripts/og-uret.mjs [sayfa]  → public/img/og/
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { ac } from './cek.mjs'

const resim = (yol, konum = 'center') => `<img src="/img/${yol}" style="object-position:${konum}">`
const telefon = ad => `<div class="tel"><img src="/img/uyg/${ad}.webp"></div>`
const KART = {
  index: ['Geleceğin', 'Evi', resim('kule-gun.webp', '50% 30%')],
  uygulama: ['Akıllı Ev', 'uygulaması', `<div class="iki">${telefon('ev')}${telefon('enerji')}</div>`],
  app: ['Akıllı Ev', 'uygulaması', `<div class="iki">${telefon('akis')}${telefon('guvenlik')}</div>`],
  odalar: ['Odalar ve', 'cihazlar', resim('oda-salon.webp')],
  enerji: ['Enerji', 'kullanımı', resim('zaman/3.webp', '78% 50%')],
  hakkimizda: [
    'Tasarım',
    'süreci',
    `<div class="renk">${['#0e1a2b', '#c79a5e', '#8a5426', '#f3ead9', '#1a2c47', '#e2c08e'].map(r => `<i style="background:${r}"></i>`).join('')}</div>`
  ],
  iletisim: ['İletişim', '', null],
  kaynaklar: ['Kaynaklar', '', resim('oda-calisma.webp', '70% 50%')],
  404: ['Sayfa', 'bulunamadı', resim('kule-gece.webp', '50% 30%')]
}
mkdirSync('public/img/og', { recursive: true })
const { t, s } = await ac({ w: 1200, h: 630 })
await s.goto('http://localhost:5173/iletisim.html')
await s.waitForTimeout(6000)
const harita = await s.evaluate(() => {
  const h = document.querySelector('#harita')
  h.classList.remove('cizilecek')
  return h.outerHTML
})
const simge = await s.evaluate(() => document.querySelector('.ust .simge').outerHTML)
const stil = await s.evaluate(() =>
  [...document.styleSheets]
    .flatMap(x => [...x.cssRules])
    .map(r => r.cssText)
    .filter(c => /\.h-|\.harita/.test(c))
    .join('\n')
)
const secilen = process.argv[2]
for (const [ad, [a, b, ic]] of Object.entries(KART).filter(([ad]) => !secilen || ad === secilen)) {
  await s.evaluate(
    ({ a, b, ic, simge, stil }) => {
      document.body.className = ''
      document.body.innerHTML = `<style>${stil}
      body{width:1200px;height:630px;overflow:hidden;background:#0e1a2b;color:#f3ead9;display:block}
      .og{position:absolute;inset:0;background:radial-gradient(90% 120% at 76% 40%,#1f3556,#0e1a2b 70%)}
      .logo{position:absolute;left:72px;top:60px;display:flex;align-items:center;gap:16px;font:400 30px var(--baslik)}.logo svg{width:52px;height:auto}
      h1{position:absolute;left:72px;bottom:64px;font:400 96px/1 var(--baslik);letter-spacing:-.02em;margin:0;white-space:nowrap}h1 em{display:block;font:italic 500 108px/.95 var(--italik);color:#e2c08e}
      .kemer{position:absolute;right:64px;top:50px;bottom:0;width:500px;border-radius:250px 250px 0 0;overflow:hidden;box-shadow:0 0 0 7px #0e1a2b,0 0 0 9px #c79a5e;background:#f3ead9}
      .kemer>img,.kemer>svg{width:100%;height:100%;object-fit:cover;display:block}
      .iki{height:100%;background:linear-gradient(#eadfca,#d3a76a)}.tel{position:absolute;top:120px;width:236px;padding:8px;border-radius:40px;background:#17140f;box-shadow:0 0 0 2px #8f7a60,0 30px 60px -10px #0009}.tel:first-child{left:22px;top:150px}.tel:last-child{right:18px;top:92px}.tel img{width:100%;border-radius:32px;display:block}
      .renk{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:130px 44px 0;height:100%;background:#eadfca}.renk i{height:210px;border-radius:99px 99px 10px 10px;box-shadow:0 0 0 1px #0e1a2b22}
      </style><div class="og"><div class="logo">${simge}Akıllı Ev</div><h1>${a}${b ? `<em>${b}</em>` : ''}</h1><div class="kemer i-sahne" style="position:absolute;padding:0;min-height:0;display:block">${ic}</div></div>`
      const h = document.querySelector('#harita')
      if (h) {
        h.setAttribute('viewBox', '430 60 330 400')
      }
    },
    { a, b, ic: ic ?? harita, simge, stil }
  )
  await s.waitForFunction(() => [...document.images].every(i => i.complete))
  await s.waitForTimeout(250)
  await sharp(await s.screenshot())
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(`public/img/og/${ad}.jpg`)
}
await t.close()
console.log('tamam')
