// Odaların arasından uçuş: oda fotoğrafları ve cihazlar derinliğe dizilir, kaydırma kamerayı ileri taşır,
// imleç bakışı eğer. En sonda balkon fotoğrafı büyüyüp ekranı doldurur.
import { ODALAR, CIHAZLAR } from '../core/devices.js'
import { T, dilDegisince } from '../core/i18n.js'

const $ = s => document.querySelector(s)
const G = import.meta.env.BASE_URL + 'img/'
// [tür, ad, x, y, derinlik]: x ve y yarım ekran cinsinden, ortadaki başlığın çevresi boş kalır
const DIZI = [
  ['oda', 'salon', -0.66, -0.3, 0],
  ['cihaz', 'kahve', 0.34, -0.62, 240],
  ['oda', 'mutfak', 0.7, 0.3, 480],
  ['cihaz', 'robot', -0.36, 0.7, 700],
  ['oda', 'yatak', -0.72, 0.34, 980],
  ['cihaz', 'isik-salon', 0.02, -0.86, 1180],
  ['oda', 'cocuk', 0.72, -0.4, 1440],
  ['cihaz', 'asistan', -0.3, -0.7, 1660],
  ['oda', 'calisma', -0.7, -0.36, 1920],
  ['cihaz', 'masalamba', 0.3, 0.74, 2140],
  ['oda', 'banyo1', 0.74, 0.28, 2400],
  ['cihaz', 'temizleyici', -0.34, 0.72, 2620],
  ['oda', 'koridor', -0.74, 0.16, 2880],
  ['cihaz', 'camasir', 0.34, -0.7, 3080],
  ['oda', 'banyo2', 0.72, -0.3, 3340]
]
const SON = 4300,
  BITIS = SON + 995 // balkonun derinliği ve ekranı tam doldurduğu yer

// Bölümü kurar ve kaydırmaya bağlar
export function dalisBolumu({ azHareket }) {
  const bolum = $('#odalar'),
    uzay = $('#dalis-uzay'),
    orta = bolum.querySelector('.dalis-orta')
  let kart = [],
    z = 0,
    zh = 0,
    ex = 0,
    ey = 0,
    hx = 0,
    hy = 0,
    calisir = false,
    acik = false

  const oda = (o, sinif = '') =>
    `<li class="d-oda ${sinif}"><a href="./odalar.html#${o}"><img src="${G}${sinif ? 'balkon-genis' : 'oda-' + o}.webp" alt="" width="1200" height="900" loading="lazy" decoding="async"><span><b>${T(ODALAR[o].ad)}</b><small>${ODALAR[o].m2} m², ${CIHAZLAR.filter(c => c.oda === o).length} ${T(['cihaz', 'devices'])}</small></span></a></li>`
  // Kartları dizer, her birine derinliğini verir
  function kur() {
    uzay.innerHTML =
      DIZI.map(([t, ad]) =>
        t === 'oda'
          ? oda(ad)
          : `<li class="d-cihaz" aria-hidden="true"><img src="${G}cihaz/${ad}.webp" alt="" width="440" height="440" loading="lazy" decoding="async"></li>`
      ).join('') + oda('balkon', 'd-son')
    kart = [...uzay.children].map((e, i) => ({
      e,
      x: DIZI[i]?.[2] ?? 0,
      y: DIZI[i]?.[3] ?? 0,
      d: DIZI[i]?.[4] ?? SON,
      son: i === DIZI.length,
      cihaz: DIZI[i]?.[0] === 'cihaz'
    }))
    for (const k of kart)
      k.e.querySelector('a')?.addEventListener('focus', e => {
        if (e.target.matches(':focus-visible')) scrollTo({ top: konum(k.d) })
      })
    ciz()
  }
  const konum = d => bolum.offsetTop + (bolum.offsetHeight - innerHeight) * Math.min(1, (d + 60) / BITIS) * 0.94

  // Kameranın derinliğine göre her kartın yerini, boyunu ve saydamlığını hesaplar
  function ciz() {
    if (azHareket) return
    const W = innerWidth,
      H = innerHeight
    uzay.style.transform = `rotateX(${(-ey * 4).toFixed(2)}deg) rotateY(${(ex * 6).toFixed(2)}deg)`
    kart.forEach((k, i) => {
      const d = k.d + 420 - z,
        gor = d < 2900 && d > (k.son ? -900 : -640)
      k.e.style.visibility = gor ? 'visible' : 'hidden'
      if (!gor) return
      const uzak = 1 - Math.min(1, Math.max(0, (d - 1300) / 1500)),
        yakin = k.son ? 1 : Math.min(1, Math.max(0, (d + 640) / 360)),
        ac = 1 + Math.max(0, d) / 1500 // uzaktakiler dışa açılır, başlık boş kalır
      k.e.style.opacity = (uzak * yakin).toFixed(3)
      k.e.style.zIndex = 1000 - i
      k.e.style.transform = `translate(-50%, -50%) translate3d(${(k.x * W * 0.6 * ac).toFixed(1)}px, ${(k.y * H * 0.56 * ac).toFixed(1)}px, ${(-d).toFixed(1)}px)${k.cihaz ? ` rotate(${(d * 0.012).toFixed(2)}deg)` : ''}`
    })
    // Balkon ekranı doldururken yazılar beyaza, zemin koyuya döner
    orta.style.setProperty('--son', Math.min(1, Math.max(0, (z - SON - 300) / 700)).toFixed(3))
  }
  function kare() {
    z += (zh - z) * 0.11
    ex += (hx - ex) * 0.07
    ey += (hy - ey) * 0.07
    ciz()
    if (acik && Math.abs(zh - z) + Math.abs(hx - ex) * 60 + Math.abs(hy - ey) * 60 > 0.3) requestAnimationFrame(kare)
    else calisir = false
  }
  const basla = () => {
    if (!calisir && acik && !azHareket) {
      calisir = true
      requestAnimationFrame(kare)
    }
  }
  function kaydir() {
    const r = bolum.getBoundingClientRect()
    zh = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)) / 0.94) * BITIS
    basla()
  }
  new IntersectionObserver(
    ([g]) => {
      acik = g.isIntersecting
      basla()
    },
    { rootMargin: '20%' }
  ).observe(bolum)
  addEventListener('scroll', kaydir, { passive: true })
  addEventListener('resize', () => {
    kaydir()
    ciz()
  })
  if (matchMedia('(pointer: fine)').matches)
    bolum.addEventListener('pointermove', e => {
      hx = (e.clientX / innerWidth) * 2 - 1
      hy = (e.clientY / innerHeight) * 2 - 1
      basla()
    })
  dilDegisince(kur)
  kur()
  kaydir()
}
