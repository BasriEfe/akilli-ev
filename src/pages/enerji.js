// Enerji ve Otomasyon: günün saatine göre akış, sahneler, tüketim grafikleri, tasarruf hesabı ve kurallar
import '../css/sayfa.css'
import '../css/enerji.css'
import { kabuk, azHareket } from '../js/ui/kabuk.js'
import { T, dilDegisince, sayi } from '../js/core/i18n.js'
import { ODALAR } from '../js/core/devices.js'
import { genel, genelAyarla, dinle, odaGucu, MODLAR } from '../js/core/store.js'
import { gun, gunOzet, yil, yilOzet, AYLAR } from '../js/core/enerji.js'
import { KURALLAR, kuralAcik, kuralSec, calistir } from '../js/core/otomasyon.js'
import { yigin, cubuk } from '../js/ui/grafik.js'
import { gokyuzu } from '../js/enerji/gokyuzu.js'
import { planHtml, planGuncelle } from '../js/uyg/plan.js'
import { bagla } from '../js/ui/bagla.js'
import { ikon } from '../js/ui/ikon.js'
const $ = s => document.querySelector(s),
  B = import.meta.env.BASE_URL
const gk = gokyuzu({ azHareket })
const KAYNAK = [
  ['gunes', ['Güneş', 'Solar'], '--g1'],
  ['pil', ['Pil', 'Battery'], '--g3'],
  ['sebeke', ['Şebeke', 'Grid'], '--g2']
]
const saatler = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00')
const gunCiz = yigin($('#gun'), {
  tip: 'alan',
  birim: 'kW',
  ondalik: 2,
  baslik: ['Evin gün içinde tükettiği elektriğin kaynağı', 'Where the house gets its electricity during the day'],
  her: 3,
  veri: () => {
    const g = gun()
    return { et: saatler, seri: KAYNAK.map(([k, ad, renk]) => ({ ad, renk, v: g[k] })) }
  }
})
// Tasarruf hesabı: panel ve pil sürgüleri yılı yeniden hesaplar
let y = yil()
const yilCiz = yigin($('#yil'), {
  tip: 'sutun',
  birim: 'kWh',
  baslik: ['Aylara göre elektrik kaynağı', 'Electricity source by month'],
  veri: () => ({ et: AYLAR, seri: KAYNAK.map(([k, ad, renk]) => ({ ad, renk, v: y[k] })) })
})
// Panel ve pil sürgülerine göre yıllık tasarrufu yazar
function yilMetin() {
  const p = +$('#panel').value,
    k = +$('#kapasite').value
  y = yil(p, k)
  const o = yilOzet(y)
  $('#panel-y').textContent = `${sayi(p, 1)} kW`
  $('#kapasite-y').textContent = `${sayi(k)} kWh`
  for (const e of [$('#panel'), $('#kapasite')])
    e.style.setProperty('--d', `${((e.value - e.min) / (e.max - e.min)) * 100}%`)
  $('#yil-sayi').innerHTML = dl([
    [['Yıllık tasarruf', 'Saved in a year'], sayi(o.kazanc) + ' ₺'],
    [['Güneş ve pilden', 'From sun and battery'], yuzde(o.oz)]
  ])
}
$('#panel').oninput = $('#kapasite').oninput = () => {
  yilMetin()
  yilCiz()
}
const odaCiz = cubuk($('#odalar'), {
  birim: 'W',
  veri: () => Object.entries(ODALAR).map(([o, v]) => ({ ad: v.ad, v: odaGucu(o), yol: `./index.html#oda=${o}` }))
})
// Oda planı: çubuğun üstüne gelince oda, odanın üstüne gelince çubuk işaretlenir
const odaPlan = $('#oda-plan')
const odaSirasi = Object.keys(ODALAR)
function odaSec(o) {
  odaPlan.querySelectorAll('.p-oda').forEach(b => b.classList.toggle('sec', b.dataset.oda === o))
  $('#odalar')
    .querySelectorAll('a')
    .forEach(a => a.classList.toggle('sec', !!o && a.hash === '#oda=' + o))
}
for (const [kap, bul] of [
  [odaPlan, e => e.target.closest('[data-oda]')?.dataset.oda],
  [$('#odalar'), e => odaSirasi.find(o => e.target.closest('a')?.hash === '#oda=' + o)]
]) {
  for (const t of ['pointerover', 'focusin']) kap.addEventListener(t, e => odaSec(bul(e)))
  for (const t of ['pointerleave', 'focusout']) kap.addEventListener(t, () => odaSec(null))
}
odaPlan.addEventListener('click', e => {
  const o = e.target.closest('[data-oda]')?.dataset.oda
  if (o) $(`#odalar a[href$="oda=${o}"]`)?.click()
})
const odaYaz = () => {
  odaCiz()
  planGuncelle(odaPlan)
}
const HAVA = [
  ['gunesli', ['Güneşli', 'Sunny'], 'gunes'],
  ['bulutlu', ['Bulutlu', 'Cloudy'], 'bulut'],
  ['yagmurlu', ['Yağmurlu', 'Rainy'], 'yagmur']
]
const dl = l => l.map(([d, v]) => `<div><dt>${T(d)}</dt><dd>${v}</dd></div>`).join(''),
  yuzde = n => T([`%${sayi(n)}`, `${sayi(n)}%`])
// Hava düğmelerini ve günlük tüketim özetini yazar
function metin() {
  $('#hava').innerHTML = HAVA.map(
    ([k, a, i]) =>
      `<button type="button" data-h="${k}" aria-pressed="${genel.hava === k}">${ikon(i, 22)}${T(a)}</button>`
  ).join('')
  const g = gunOzet()
  $('#gun-sayi').innerHTML = dl([
    [['Bugünkü üretim', 'Produced today'], sayi(g.uretim, 1) + ' kWh'],
    [['Evin kendi payı', 'From its own sun'], yuzde(g.oz)],
    [['Şebekeden alınan', 'Bought from the grid'], sayi(g.sebeke, 1) + ' kWh'],
    [['Bugünkü tasarruf', 'Saved today'], sayi(g.kazanc) + ' ₺']
  ])
  yilMetin()
}
const modYaz = () => {
  $('#modlar').innerHTML = Object.entries(MODLAR)
    .map(
      ([k, m]) =>
        `<button type="button" data-mod="${k}" aria-pressed="${genel.mod === k}">${ikon(m.ikon, 32)}<b>${T(m.ad)}</b><span>${T(m.aciklama)}</span></button>`
    )
    .join('')
}
const kuralYaz = () => {
  $('#kurallar').innerHTML = KURALLAR.map(
    k =>
      `<li class="kural">${ikon(k.ikon, 32)}<div><h3>${T(k.eger)}</h3><p>${T(k.yap)}</p></div><button type="button" class="kural-dene" data-dene="${k.id}">${T(['Şimdi dene', 'Try it now'])}</button><button type="button" class="anahtar" role="switch" aria-checked="${kuralAcik(k.id)}" data-kural="${k.id}" aria-label="${T(k.eger)}"><i></i></button></li>`
  ).join('')
}
$('#hava').onclick = e => {
  const h = e.target.closest('[data-h]')?.dataset.h
  h && genelAyarla({ hava: h })
}
$('#kurallar').onclick = e => {
  const k = e.target.closest('[data-kural]'),
    d = e.target.closest('[data-dene]')
  if (k) {
    const v = !kuralAcik(k.dataset.kural)
    kuralSec(k.dataset.kural, v)
    k.setAttribute('aria-checked', v)
  }
  if (d) calistir(KURALLAR.find(x => x.id === d.dataset.dene))
}
let sonHava = genel.hava
const hepsi = () => {
  metin()
  modYaz()
  kuralYaz()
  odaPlan.innerHTML = planHtml({ guc: true })
  odaYaz()
}
hepsi()
dilDegisince(hepsi)
dinle(() => {
  odaYaz()
  if (sonHava !== genel.hava) {
    sonHava = genel.hava
    metin()
    gunCiz()
  }
})
// 3D ev: yalnızca ekrana girince yüklenir, o ana kadar aynı görünümün resmi durur
const kap = $('#ev-kap')
kap.style.backgroundImage = `url(${B}img/mod-${genel.mod || 'sabah'}.webp)`
new IntersectionObserver(
  (l, g) => {
    if (!l.some(x => x.isIntersecting)) return
    g.disconnect()
    evKur()
  },
  { threshold: 0.2 }
).observe(kap)
// Sahne seçince ışığı değişen 3D evi kurar
async function evKur() {
  const n = $('#ev-not')
  try {
    const { Ev } = await import('../js/three/sahne.js'),
      ev = new Ev($('#ev'), { kus: true })
    await ev.yukle(p => {
      n.textContent = T(['Ev açılıyor, ', 'Opening the house, ']) + yuzde(p * 100)
    })
    kap.classList.add('hazir')
    kap.addEventListener('pointermove', e => {
      const r = kap.getBoundingClientRect()
      ev.fareX = ((e.clientX - r.left) / r.width) * 2 - 1
      ev.fareY = ((e.clientY - r.top) / r.height) * 2 - 1
    })
    if (import.meta.env.DEV) window.ev = ev
  } catch (e) {
    console.info('3D ev açılamadı, sabit görsel kaldı', e?.message)
    n.hidden = true
  }
}
bagla()
kabuk().then(gk.basla)
