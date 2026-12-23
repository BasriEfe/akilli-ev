// Odalar ve Cihazlar: canlı ev planı, oda şeridi, arama ve cihazı yerinde açıp kapatma
import '../css/sayfa.css'
import '../css/odalar.css'
import { kabuk, lenis, azHareket } from '../js/ui/kabuk.js'
import { T, sayi, adet, dilDegisince } from '../js/core/i18n.js'
import { ODALAR, CIHAZLAR, CIHAZ, TURLER, turGrubu } from '../js/core/devices.js'
import { durum, dinle, toplamGuc, guce } from '../js/core/store.js'
import { acikIsik, acikCihazlar } from '../js/core/takip.js'
import { planHtml, planGuncelle, planYaklas, kisaAd } from '../js/uyg/plan.js'
import { bagla, guncelle, acilir } from '../js/ui/bagla.js'
import { ikon, ikonlariKoy } from '../js/ui/ikon.js'
import { cal } from '../js/ui/ses.js'

const $ = s => document.querySelector(s),
  B = import.meta.env.BASE_URL
let tur = '',
  ara = ''
// Arama harf büyüklüğüne ve Türkçe karakterlere takılmaz
const duz = m =>
  m
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')

// --- Sayfayı çiz ---
const kart = c => `<li class="cihaz" data-id="${c.id}" data-kart>
  <img src="${B}img/cihaz/${c.id}.webp" alt="" width="440" height="440" loading="lazy">
  <div><h3><a href="./index.html#oda=${c.oda}&cihaz=${c.id}" data-imlec="3D'de aç|Open in 3D">${T(c.ad)}</a></h3><p data-oz="${c.id}"></p></div>
  ${acilir(c.id) ? `<button type="button" class="anahtar" role="switch" data-tog="${c.id}" aria-label="${T(c.ad)}"><i></i></button>` : ''}</li>`

// Bir odanın bölümü: görsel, ışık düğmesi ve cihaz kartları
function odaBolumu([o, v]) {
  const l = CIHAZLAR.filter(c => c.oda === o),
    isik = CIHAZ['isik-' + o],
    yer = `${B}img/oda-${o}`
  return `<section class="oda" id="${o}" data-oda="${o}"><div class="sar">
    <div class="oda-kunye">
      <div class="oda-gorsel">
        <a href="./index.html#oda=${o}" data-imlec="İçeri gir|Walk in" aria-label="${T([`${v.ad[0]}, 3D'de gez`, `${v.ad[1]}, walk in 3D`])}">
          <img class="tema-gun" src="${yer}.webp" alt="" width="1200" height="900" loading="lazy"><img class="tema-gece" src="${yer}-gece.webp" alt="" width="1200" height="900" loading="lazy"></a>
        ${isik ? `<button type="button" class="oda-isik" data-isik-dugme="${isik.id}">${ikon('isik', 22)}<span></span></button>` : ''}
      </div>
      <h2>${T(v.ad)}</h2>
      <div class="oda-satir"><p>${v.m2} m², ${l.length} ${T(['cihaz', 'devices'])}, <span data-watt="${o}"></span></p><a class="cizgi-link" href="./index.html#oda=${o}">${T(["3D'de gez", 'Walk in 3D'])}</a></div>
    </div>
    <ul class="cihazlar">${l.map(kart).join('')}</ul></div></section>`
}
// Bütün odaları yazar
function ciz() {
  $('#tur').innerHTML = [['', ['Bütün türler', 'All types']], ...Object.entries(TURLER)]
    .map(([k, a]) => `<option value="${k}"${tur === k ? ' selected' : ''}>${T(a)}</option>`)
    .join('')
  $('#serit ul').innerHTML =
    Object.keys(ODALAR)
      .map(o => `<li><a href="#${o}" data-git="${o}">${kisaAd(o)}</a></li>`)
      .join('') + '<i aria-hidden="true"></i>'
  $('#odalar').innerHTML = Object.entries(ODALAR).map(odaBolumu).join('')
  $('#plan').innerHTML =
    planHtml() + `<p class="plan-ipucu">${T(['Odaya dokun, cihazlarına in.', 'Tap a room to go to its devices.'])}</p>`
  suz()
  guncelle()
  canli()
  izle()
}
// Evin durumu değişince plan, cümle ve oda fotoğrafları güncellenir
function canli() {
  planGuncelle($('#plan'))
  const n = acikIsik().length,
    c = acikCihazlar().length
  $('#o-cumle').textContent = T([
    `${sayi(c)} cihaz açık, ${n ? `${n} ışık yanıyor` : 'ışıklar kapalı'}. Ev ${sayi(toplamGuc())}\u00a0W çekiyor.`,
    `${adet(sayi(c), 'device')} on, ${n ? `${adet(n, 'light')} lit` : 'lights off'}. The house draws ${sayi(toplamGuc())}\u00a0W.`
  ])
  document.querySelectorAll('[data-isik-dugme]').forEach(b => {
    const s = durum[b.dataset.isikDugme],
      g = b.closest('.oda-gorsel')
    g.classList.toggle('karanlik', !s.on)
    g.style.setProperty('--parlak', s.on ? 0.72 + (s.bri / 100) * 0.32 : 0)
    b.setAttribute('aria-pressed', s.on)
    b.lastElementChild.textContent = T(s.on ? ['Işığı kapat', 'Light off'] : ['Işığı aç', 'Light on'])
  })
}

// --- Arama ve tür süzgeci ---
function suz() {
  const a = duz(ara.trim())
  let n = 0
  for (const o in ODALAR) {
    const s = document.getElementById(o),
      odaAd = duz(ODALAR[o].ad.join(' '))
    let k = 0
    s.querySelectorAll('.cihaz').forEach(e => {
      const c = CIHAZ[e.dataset.id],
        v = (!tur || turGrubu(c.tur) === tur) && (!a || duz(c.ad.join(' ')).includes(a) || odaAd.includes(a))
      e.hidden = !v
      k += v
    })
    s.hidden = !k
    n += k
  }
  document.body.classList.toggle('ariyor', !!(a || tur))
  $('#bos').hidden = n > 0
  $('#sonuc').textContent = T([`${n} cihaz listeleniyor`, `${adet(n, 'device')} listed`])
}
$('#o-ara').onsubmit = e => {
  e.preventDefault()
  $('#ara').blur()
}
$('#ara').oninput = e => {
  ara = e.target.value
  suz()
}
$('#tur').onchange = e => {
  tur = e.target.value
  suz()
}
$('#temizle').onclick = () => {
  ara = tur = $('#ara').value = $('#tur').value = ''
  suz()
  $('#ara').focus()
}

// --- Odaya git: plan önce odaya yaklaşır, sonra sayfa bölüme iner ---
const PAY = 150
function git(o, bekle = 0) {
  const e = document.getElementById(o)
  if (!e || e.hidden) return
  setTimeout(() => {
    lenis && !azHareket ? lenis.scrollTo(e, { duration: 1.3, lock: true }) : e.scrollIntoView()
    history.replaceState(null, '', '#' + o)
  }, bekle)
}
$('#plan').addEventListener('click', e => {
  const o = e.target.closest('[data-oda]')?.dataset.oda
  if (!o) return
  cal('gecis')
  if (azHareket) return git(o)
  planYaklas($('#plan'), o)
  git(o, 520)
  setTimeout(() => planYaklas($('#plan'), null), 2300)
})
$('#serit').addEventListener('click', e => {
  const o = e.target.closest('[data-git]')?.dataset.git
  if (o) {
    e.preventDefault()
    e.stopPropagation()
    git(o)
  }
})
document.addEventListener('click', e => {
  const b = e.target.closest('[data-isik-dugme]')
  if (b) {
    const id = b.dataset.isikDugme
    guce(id, !durum[id].on)
    cal(durum[id].on ? 'ac' : 'kapa')
  }
})

// --- Şerit: ekrandaki oda işaretlenir, çizgi ona kayar ---
let goz
// Plandan seçilen odaya kaydırır
function sec(o) {
  const a = $(`#serit [data-git="${o}"]`),
    iz = $('#serit i'),
    ul = $('#serit ul')
  if (!a) return
  document
    .querySelectorAll('#serit a')
    .forEach(x => (x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')))
  iz.style.cssText = `transform:translateX(${a.offsetLeft}px);width:${a.offsetWidth}px;opacity:1`
  ul.scrollTo({ left: a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: azHareket ? 'instant' : 'smooth' })
}
function izle() {
  goz?.disconnect()
  goz = new IntersectionObserver(l => l.forEach(x => x.isIntersecting && sec(x.target.id)), {
    rootMargin: '-45% 0px -54% 0px'
  })
  document.querySelectorAll('.oda').forEach(o => goz.observe(o))
}

// Sayfanın başında oda şeridi ekranın altına gelir; asistan düğmesi o sırada şeridin üstünde durur
const yukselt = () => {
  const ust = $('.o-ust'),
    y = ust.offsetTop + ust.offsetHeight,
    biner = scrollY < 90 && y < innerHeight && y + $('#serit').offsetHeight > innerHeight - 84
  document.documentElement.style.setProperty('--as-yuk', biner ? `${innerHeight - y}px` : '0px')
}
new ResizeObserver(yukselt).observe($('.o-ust'))
addEventListener('scroll', yukselt, { passive: true })
addEventListener('resize', yukselt)

// İmlecin altındaki kart hafifçe aydınlanır
$('#odalar').addEventListener(
  'pointermove',
  e => {
    const k = e.target.closest('.cihaz')
    if (!k || e.pointerType !== 'mouse') return
    const r = k.getBoundingClientRect()
    k.style.setProperty('--fx', e.clientX - r.left + 'px')
    k.style.setProperty('--fy', e.clientY - r.top + 'px')
  },
  { passive: true }
)

let kare
dinle(() => {
  cancelAnimationFrame(kare)
  kare = requestAnimationFrame(canli)
})
ciz()
dilDegisince(ciz)
bagla()
ikonlariKoy()
kabuk().then(() => {
  const o = location.hash.slice(1)
  if (ODALAR[o]) git(o, 200)
})
