// Canlı ev planı: evin 3D'den alınmış üst görünüşü. Işığı açık odalar parlar, odaya dokununca plan ona yaklaşır.
import '../../css/canli.css'
import { PLAN, PLAN_ORAN } from '../core/plan.js'
import { ODALAR, CIHAZ } from '../core/devices.js'
import { durum, odaGucu } from '../core/store.js'
import { T, sayi } from '../core/i18n.js'
import { iklim, acikIsik, calisanlar } from '../core/takip.js'

const yol = ad => new URL(`${import.meta.env.BASE_URL}img/plan/${ad}.webp`, document.baseURI)
const kesit = o => `polygon(${PLAN[o].map(([x, y]) => `${x}% ${y}%`).join(',')})`
const kutu = o => {
  const x = PLAN[o].map(k => k[0]),
    y = PLAN[o].map(k => k[1]),
    a = Math.min(...x),
    b = Math.min(...y)
  return { x: a, y: b, w: Math.max(...x) - a, h: Math.max(...y) - b }
}
export const kisaAd = o => T(ODALAR[o].kisa || ODALAR[o].ad)

// Odanın ışık seviyesi (0-1): ana ışık yoksa lambalar hafifçe aydınlatır
function parlaklik(o) {
  const l = acikIsik(o)
  if (!l.length) return 0
  const ana = durum['isik-' + o]
  return ana?.on ? 0.4 + (0.6 * ana.bri) / 100 : 0.38
}
// Ekran okuyucu için odanın tek cümlelik hâli. Ekranda yazan ad ve değerle başlar
function anlat(o, calisan, deger) {
  const acik = acikIsik(o).length > 0,
    isi = iklim(o).isi,
    watt = sayi(odaGucu(o)),
    liste = calisan.map(x => T(CIHAZ[x.id].ad)).join(', ')
  return T([
    `${kisaAd(o)} ${deger}, ${acik ? 'ışık açık' : 'ışık kapalı'}, ${isi} derece, ${watt} watt${liste ? `, çalışıyor: ${liste}` : ''}`,
    `${kisaAd(o)} ${deger}, ${acik ? 'lights on' : 'lights off'}, ${isi} degrees, ${watt} watts${liste ? `, running: ${liste}` : ''}`
  ])
}

// guc: true verilirse odalar ışığa değil anlık elektrik kullanımına göre renklenir (Enerji sayfası)
export function planHtml({ guc = false } = {}) {
  // Yoğun ekranlarda büyük, diğerlerinde küçük görsel iner
  const ek = devicePixelRatio * Math.min(innerWidth, 900) > 850 ? '' : '-800',
    odalar = Object.keys(PLAN)
  return `<div class="plan" style="--oran:${PLAN_ORAN};--isik-gun:url(${yol('gun-isik' + ek)});--isik-gece:url(${yol('gece-isik' + ek)})">
    <div class="plan-ic">
      <img class="p-gun" src="${yol('gun' + ek)}" alt="" width="1400" height="898"><img class="p-gece" src="${yol('gece' + ek)}" alt="" width="1400" height="898">
      ${odalar.map(o => `<i class="p-isik" data-isik="${o}" style="clip-path:${kesit(o)};--s:${Math.round(kutu(o).x * 5)}ms"></i>`).join('')}
      ${guc ? odalar.map(o => `<i class="p-guc" data-guc="${o}" style="clip-path:${kesit(o)}"></i>`).join('') : ''}
    </div>
    ${odalar
      .map(o => {
        const k = kutu(o)
        return `<button type="button" class="p-oda" data-oda="${o}" style="--x:${k.x}%;--y:${k.y}%;--w:${k.w}%;--h:${k.h}%"><span><b>${kisaAd(o)}</b> <small></small></span></button>`
      })
      .join('')}
  </div>`
}

// Planı evin durumuna göre boyar
export function planGuncelle(kok) {
  const p = kok.querySelector('.plan')
  if (!p) return
  const c = calisanlar(),
    enCok = Math.max(1, ...Object.keys(PLAN).map(odaGucu))
  for (const o in PLAN) {
    p.querySelector(`[data-isik=${o}]`).style.opacity = parlaklik(o)
    const b = p.querySelector(`[data-oda=${o}]`),
      l = c.filter(x => CIHAZ[x.id].oda === o)
    const g = p.querySelector(`[data-guc=${o}]`)
    if (g) g.style.opacity = Math.sqrt(odaGucu(o) / enCok) * 0.82
    const deger = (b.querySelector('small').textContent = g ? `${sayi(odaGucu(o))} W` : iklim(o).isi + '°')
    b.classList.toggle('calisiyor', l.length > 0)
    b.setAttribute('aria-label', anlat(o, l, deger))
  }
}

// Odaya yaklaşır; o boşsa bütün eve döner
export function planYaklas(kok, o) {
  const p = kok.querySelector('.plan')
  if (!p) return
  const ic = p.querySelector('.plan-ic')
  p.classList.toggle('yakin', !!o)
  p.querySelectorAll('.p-oda').forEach(b => {
    const s = b.dataset.oda === o
    b.classList.toggle('secili', s)
    b.setAttribute('aria-expanded', s)
  })
  p.querySelector('.p-tek')?.remove()
  if (!o) {
    ic.style.transform = ''
    return
  }
  const k = kutu(o),
    b = Math.min(2.3, 88 / k.w, 88 / k.h),
    x = 50 - (k.x + k.w / 2) * b,
    y = 50 - (k.y + k.h / 2) * b
  ic.style.transform = `translate(${x}%, ${y}%) scale(${b})`
  // Seçilen oda tam renkli kalır, evin geri kalanı soluklaşır
  const t = document.createElement('i')
  t.className = 'p-tek'
  t.style.clipPath = kesit(o)
  t.style.backgroundImage = `url(${ic.querySelector(document.documentElement.dataset.tema === 'gece' ? '.p-gece' : '.p-gun').src})`
  ic.insertBefore(t, ic.querySelector('.p-isik'))
  p.querySelectorAll('.p-isik').forEach(e => e.classList.toggle('on', e.dataset.isik === o))
}
