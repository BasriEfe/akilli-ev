// Evin şu anki durumu, künyesi ve kapanış: sayılar evin gerçek verisinden gelir, düğmeler evi gerçekten değiştirir.
import { ODALAR, CIHAZLAR } from '../core/devices.js'
import { durum, dinle, toplamGuc, ayarla, birlikte, sirayla, geriAl } from '../core/store.js'
import { evCumlesi, acikIsik, isikMi, bugun } from '../core/takip.js'
import { PANEL_KW, PIL_KWH } from '../core/enerji.js'
import { T, sayi, dilDegisince } from '../core/i18n.js'
import { ikon } from '../ui/ikon.js'
import { bildir } from '../ui/kabuk.js'
import { akisKur } from '../ui/akis.js'

const $ = s => document.querySelector(s)
const PERDE = CIHAZLAR.filter(c => c.tur === 'perde' && c.id !== 'tente').map(c => c.id)

// Evin o anki hâlini, enerji akışını ve künyeyi yazar
export function durumBolumu({ azHareket }) {
  const canli = $('#canli')
  let akis,
    eski = {},
    gorundu = false
  const deger = () => [
    ['guc', ['Şu an çekilen güç', 'Power right now'], toplamGuc(), v => sayi(v) + ' W'],
    ['isik', ['Yanan ışık', 'Lights on'], acikIsik().length, v => sayi(v)],
    ['bugun', ['Bugünkü tüketim', 'Used today'], bugun().kwh, v => sayi(v, 1) + ' kWh'],
    ['kapi', ['Giriş kapısı', 'Front door'], durum.kilit.kilitli ? T(['Kilitli', 'Locked']) : T(['Açık', 'Open'])]
  ]
  // Sayı eski değerinden yenisine akar
  function say(e, a, b, yaz) {
    cancelAnimationFrame(e.kare)
    if (azHareket || !gorundu) {
      e.textContent = yaz(b)
      return
    }
    const t0 = performance.now(),
      sure = 900
    const g = t => {
      const q = Math.min(1, (t - t0) / sure),
        s = 1 - (1 - q) ** 4
      e.textContent = yaz(a + (b - a) * s)
      if (q < 1) e.kare = requestAnimationFrame(g)
    }
    e.kare = requestAnimationFrame(g)
  }
  // Değerleri evin son durumuna göre yeniler
  function yaz() {
    if (!canli.children.length)
      canli.innerHTML = deger()
        .map(([k, ad]) => `<div><dt>${T(ad)}</dt><dd data-k="${k}"></dd></div>`)
        .join('')
    for (const [k, , v, bicim] of deger()) {
      const e = canli.querySelector(`[data-k=${k}]`)
      if (!bicim) {
        e.textContent = v
        continue
      }
      if (eski[k] !== v) {
        say(e, eski[k] ?? 0, v, bicim)
        eski[k] = v
      }
    }
    const c = evCumlesi()
    $('#durum-cumle').textContent = `${T(c.baslik)}. ${T(c.alt)}.`
    const isik = acikIsik().length,
      perde = PERDE.some(p => durum[p].acik > 5)
    $('#durum-dugme').innerHTML = [
      ['isik', 'isik', isik ? ['Işıkları kapat', 'Lights off'] : ['Işıkları aç', 'Lights on']],
      ['perde', 'perde', perde ? ['Perdeleri kapat', 'Close the curtains'] : ['Perdeleri aç', 'Open the curtains']],
      [
        'kilit',
        durum.kilit.kilitli ? 'kilit' : 'kilit',
        durum.kilit.kilitli ? ['Kapıyı aç', 'Unlock the door'] : ['Kapıyı kilitle', 'Lock the door']
      ]
    ]
      .map(([k, i, ad]) => `<button type="button" class="cip" data-yap="${k}">${ikon(i, 20)}${T(ad)}</button>`)
      .join('')
    akis?.()
  }
  $('#durum-dugme').addEventListener('click', e => {
    const k = e.target.closest('[data-yap]')?.dataset.yap
    if (!k) return
    if (k === 'kilit') {
      const v = !durum.kilit.kilitli
      ayarla('kilit', { kilitli: v })
      return bildir(
        v ? ['Kapı kilitlendi.', 'The door is locked.'] : ['Kapının kilidi açıldı.', 'The door is unlocked.']
      )
    }
    if (k === 'perde') {
      const v = PERDE.some(p => durum[p].acik > 5) ? 0 : 100
      return sirayla(
        PERDE.map(p => [p, { acik: v }]),
        160
      )
    }
    const kapat = acikIsik().length > 0,
      l = CIHAZLAR.filter(c => isikMi(c) && durum[c.id].on === kapat).map(c => [c.id, { on: !kapat }])
    sirayla(l, 90)
  })
  // Ev hakkındaki bilgi listesi
  function kunye() {
    const m2 = Object.values(ODALAR).reduce((t, o) => t + o.m2, 0)
    const L = [
      [['Kat', 'Floor'], T(['27. kat', '27th floor'])],
      [['Alan', 'Area'], m2 + ' m²'],
      [['Oda ve alan', 'Rooms and areas'], Object.keys(ODALAR).length],
      [['Akıllı cihaz', 'Smart devices'], CIHAZLAR.length],
      [['Güneş paneli', 'Solar panels'], sayi(PANEL_KW, 1) + ' kW'],
      [['Pil', 'Battery'], PIL_KWH + ' kWh']
    ]
    $('#kunye-liste').innerHTML = L.map(([a, b]) => `<div><dt>${T(a)}</dt><dd>${b}</dd></div>`).join('')
  }
  function kur() {
    canli.innerHTML = ''
    eski = {}
    akis = akisKur($('#durum-akis'))
    kunye()
    yaz()
  }
  new IntersectionObserver(
    ([g], o) => {
      if (g.isIntersecting) {
        gorundu = true
        eski = {}
        yaz()
        o.disconnect()
      }
    },
    { threshold: 0.3 }
  ).observe(canli)
  dinle(yaz)
  dilDegisince(kur)
  kur()

  // Kapanış ve künye görselleri kaydırırken çerçevesinin içinde kayar
  if (!azHareket) {
    const g = [...document.querySelectorAll('.kunye-kemer img')].map(e => [e, 9]).concat([[$('#kapanis-gorsel'), 12]])
    const kay = () => {
      for (const [e, m] of g) {
        const r = e.parentElement.getBoundingClientRect()
        if (r.bottom < -80 || r.top > innerHeight + 80) continue
        const q = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2)
        e.style.transform = `translateY(${(q * m).toFixed(2)}%) scale(1.2)`
      }
    }
    addEventListener('scroll', kay, { passive: true })
    kay()
  }
}
