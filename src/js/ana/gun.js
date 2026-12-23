// Evde bir gün: kaydırdıkça saat ilerler, bir sonraki sahne alttan kemer biçiminde açılır.
import { MODLAR, modUygula, modSayisi, genel, dinle, geriAl } from '../core/store.js'
import { T, adet, dilDegisince } from '../core/i18n.js'
import { ikon } from '../ui/ikon.js'
import { bildir } from '../ui/kabuk.js'

const $ = s => document.querySelector(s)
// Sahne ve günün hangi dakikasında olduğu. Tatilin saati yok
const GUN = [
  ['sabah', 7 * 60 + 15],
  ['cikis', 8 * 60 + 40],
  ['misafir', 19 * 60],
  ['film', 21 * 60 + 30],
  ['uyku', 23 * 60 + 45],
  ['tatil', null]
]
const saatYaz = d => `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(Math.floor(d % 60)).padStart(2, '0')}`
const yumusak = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Bölümü kurar: her sahne bir saat, kaydırdıkça sıradaki sahneye geçilir
export function gunBolumu({ azHareket, git, evdeGor }) {
  const bolum = $('#sahneler'),
    gorsel = $('#gun-gorsel'),
    yazi = $('#gun-yazi'),
    saat = $('#gun-saat'),
    serit = $('#gun-serit')
  const kok = import.meta.env.BASE_URL
  gorsel.innerHTML = GUN.map(
    ([k]) =>
      `<picture data-mod="${k}"><source media="(max-aspect-ratio: 3/4)" srcset="${kok}img/gun/${k}-dik.webp"><img src="${kok}img/gun/${k}.webp" alt="" width="1920" height="1200" loading="lazy" decoding="async"></picture>`
  ).join('')
  const resim = [...gorsel.children]
  // Bölüme yaklaşırken görseller önceden çözülür, kaydırma takılmaz
  new IntersectionObserver(
    ([g], o) => {
      if (!g.isIntersecting) return
      o.disconnect()
      gorsel.querySelectorAll('img').forEach(i => {
        i.loading = 'eager'
        i.decode?.().catch(() => {})
      })
    },
    { rootMargin: '250% 0px' }
  ).observe(bolum)
  let simdi = -1

  // Seçili sahnenin saatini ve açıklamasını yazar
  function yaz(i) {
    if (i === simdi) return
    simdi = i
    const [k] = GUN[i],
      m = MODLAR[k]
    yazi.innerHTML = `<h3>${T(m.ad)}</h3><p>${T(m.aciklama)}</p>`
    serit
      .querySelectorAll('button')
      .forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')))
    uygulandi()
  }
  function uygulandi() {
    const k = GUN[Math.max(0, simdi)][0],
      b = $('#gun-uygula'),
      acik = genel.mod === k
    b.disabled = acik
    b.firstElementChild.textContent = acik
      ? T(['Bu sahne açık', 'This scene is on'])
      : T(['Bu sahneyi uygula', 'Apply this scene'])
  }
  // Görselleri ve saat şeridini oluşturur
  function kur() {
    serit.innerHTML = GUN.map(([k, d]) => {
      const ad = T(MODLAR[k].ad),
        saat = d === null ? T(['Hafta sonu', 'Weekend']) : saatYaz(d)
      return `<li><button type="button" data-sira="${k}" aria-label="${ad} ${saat}">${ikon(MODLAR[k].ikon, 22)}<span>${ad}</span> <small>${saat}</small></button></li>`
    }).join('')
    const i = Math.max(0, simdi)
    simdi = -1
    yaz(i)
    kaydir()
  }

  // İlerleme 0'dan son sahneye kadar akar; her aralığın ortasında kemer açılır
  function kaydir() {
    const r = bolum.getBoundingClientRect()
    if (r.top > innerHeight || r.bottom < 0) return
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * (GUN.length - 1),
      i = Math.min(GUN.length - 2, Math.floor(p)),
      a = p - i
    resim.forEach((e, j) => {
      const t = j <= i ? 1 : j === i + 1 ? yumusak(0.18, 0.82, a) : 0
      e.style.visibility = (t > 0 && !(j < i)) || j === i ? 'visible' : 'hidden'
      if (azHareket) {
        e.style.opacity = t
        return
      }
      const yan = (1 - t) * 34,
        ust = (1 - t) * 100
      e.style.clipPath =
        t >= 1 ? '' : `inset(${ust}% ${yan}% 0 ${yan}% round ${50 * (1 - t) + 1}vw ${50 * (1 - t) + 1}vw 0 0)`
      e.style.setProperty('--b', (j === i ? 1 + 0.06 * a : 1.16 - 0.16 * t).toFixed(4))
    })
    yaz(a > 0.5 ? i + 1 : i)
    // Saat iki sahne arasında gerçekten ilerler
    const x = GUN[i][1],
      y = GUN[i + 1][1],
      t = yumusak(0.18, 0.82, a)
    saat.textContent = y === null ? (a > 0.5 ? T(['Hafta sonu', 'Weekend']) : saatYaz(x)) : saatYaz(x + (y - x) * t)
    bolum.style.setProperty('--p', (p / (GUN.length - 1)).toFixed(4))
  }

  serit.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.sira
    if (!k) return
    const i = GUN.findIndex(g => g[0] === k),
      y = bolum.offsetTop + ((bolum.offsetHeight - innerHeight) * i) / (GUN.length - 1)
    git(y)
  })
  $('#gun-uygula').addEventListener('click', () => {
    const k = GUN[simdi][0],
      n = modSayisi(k),
      kayit = modUygula(k)
    bildir([`${MODLAR[k].ad[0]}: ${n} cihaz ayarlandı.`, `${MODLAR[k].ad[1]}: ${adet(n, 'device')} set.`], {
      ad: ['Evde gör', 'See it in the house'],
      yap: evdeGor
    })
    return kayit
  })
  addEventListener('scroll', kaydir, { passive: true })
  addEventListener('resize', kaydir)
  dinle(uygulandi)
  dilDegisince(kur)
  kur()
}
