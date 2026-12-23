// Ev telefona girer: kuş bakışındaki 3D ev küçülür ve uygulamadaki canlı plana dönüşür.
// Ardından kaydırdıkça telefonda uygulamanın gerçek ekranları değişir.
import { PLAN } from '../core/plan.js'

const $ = s => document.querySelector(s)
const ara = (a, b, t) => a + (b - a) * t
const yumusak = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Evin telefona girdiği bölümü yönetir. index.js kaydırma konumunu buraya iletir
export function telefonSahnesi({ ev, azHareket, kaydirAdima }) {
  const sahne = $('#sahne'),
    kap = $('#ev-kap'),
    bolum = $('#tel-sahne'),
    tel = $('#tel')
  const adimlar = [...document.querySelectorAll('#ts-adim li')]
  const dar = matchMedia('(max-width: 899px)')
  let uyg = null,
    hedef = null,
    kutu = null,
    adim = -1,
    oran = 0

  // Geniş ekranda telefon menünün altına bütünüyle sığacak kadar ölçeklenir (gerçek boyu 812 px)
  const sigdir = () =>
    dar.matches
      ? tel.style.removeProperty('--ts')
      : tel.style.setProperty('--ts', Math.min(1.3, (innerHeight - 116) / 812).toFixed(3))
  sigdir()
  addEventListener('resize', sigdir)

  // Uygulama ancak yaklaşınca iner
  const yukle = () =>
    (uyg ??= import('../ui/uyg.js').then(m => {
      requestAnimationFrame(() => {
        olc()
        yaz()
      })
      return m
    }))

  // Telefondaki planın sahnedeki yeri (telefon yerine oturmuşken ölçülür)
  function olc() {
    const p = tel.querySelector('.plan')
    kutu = ev?.icHazir ? ev.planKutu(PLAN) : null
    if (!p) return
    bolum.classList.add('olculuyor')
    const s = sahne.getBoundingClientRect(),
      r = p.getBoundingClientRect()
    bolum.classList.remove('olculuyor')
    if (r.width) hedef = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }
  }

  // Görünen pencere tam ekrandan planın üstüne iner, tuval de içindeki evi tam planın yerine taşır
  function yaz() {
    const q = ev && !azHareket ? ev.qh : oran
    bolum.classList.toggle('var', q > 0 || oran > 0)
    bolum.style.setProperty('--g', yumusak(0.35, 0.9, q).toFixed(4))
    kap.style.opacity = 1 - yumusak(azHareket ? 0.2 : 0.86, 1, q)
    kap.style.visibility = q >= 1 ? 'hidden' : ''
    if (azHareket || !ev || !q || q >= 1) {
      kap.style.transform = kap.style.clipPath = ''
      return
    }
    if (!hedef) olc()
    kutu ??= ev.icHazir ? ev.planKutu(PLAN) : null
    const W = ev.w,
      H = ev.h,
      t = yumusak(0, 1, q)
    const h = hedef || { x: W * 0.3, y: H * 0.3, w: W * 0.4, h: W * 0.26 }
    const k = kutu || { x: 0, y: (H - (W * h.h) / h.w) / 2, w: W, h: (W * h.h) / h.w }
    const son = h.w / k.w,
      olcek = ara(1, son, t),
      tx = (h.x - k.x * son) * t,
      ty = (h.y - k.y * son) * t
    const px = h.x * t,
      py = h.y * t,
      pw = ara(W, h.w, t),
      ph = ara(H, h.h, t)
    const sol = (px - tx) / olcek,
      ust = (py - ty) / olcek,
      sag = W - (px + pw - tx) / olcek,
      alt = H - (py + ph - ty) / olcek
    kap.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${olcek.toFixed(5)})`
    kap.style.clipPath = `inset(${ust.toFixed(1)}px ${sag.toFixed(1)}px ${alt.toFixed(1)}px ${sol.toFixed(1)}px round ${((26 * Math.min(1, t * 3)) / olcek).toFixed(1)}px)`
  }

  // Telefon yerine oturunca 3D çizim durur, geri dönünce kaldığı yerden sürer
  function kare() {
    yaz()
    if (ev.q >= 1 && ev.qh >= 1 && !ev.durdur) {
      ev.durdur = duran = true
      ev.ayar()
    }
  }
  let duran = false

  // Her kaydırmada çağrılır: q evin telefona ne kadar girdiği (0-1), a gösterilecek adım
  function kaydir(q, a) {
    oran = q
    if (q > 0 || a >= 0) yukle()
    kap.style.pointerEvents = q > 0.02 ? 'none' : ''
    if (ev) {
      ev.q = q
      if (duran && q < 1) {
        duran = false
        ev.durdur = false
        ev.ayar()
      }
      if (!ev.calisir && !duran) {
        ev.qh = q
        yaz()
      }
      if (azHareket) yaz()
    } else yaz()
    if (q >= 0.5 && a !== adim) sec(Math.max(0, a))
  }
  // Adımı seçer ve telefondaki uygulamada o ekranı açar
  function sec(a) {
    if (a === adim) return
    const ilk = adim < 0
    adim = a
    adimlar.forEach((li, i) => {
      li.classList.toggle('aktif', i === a)
      i === a ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')
    })
    if (!ilk) uyg?.then(m => m.ekranAc(adimlar[a].dataset.ekran, { yerine: true }))
  }
  adimlar.forEach((li, i) => li.querySelector('button').addEventListener('click', () => kaydirAdima(i)))

  // Telefon ekranında küçük kopya yalnızca gösterir; geniş ekranda dokunulur
  const izin = () => {
    $('#uyg').inert = dar.matches
  }
  izin()
  dar.addEventListener('change', izin)
  addEventListener('resize', () => {
    hedef = kutu = null
    requestAnimationFrame(() => {
      olc()
      yaz()
    })
  })
  adimlar[0].classList.add('aktif')

  return { yukle, kaydir, kare, olc, adimSayisi: adimlar.length }
}
