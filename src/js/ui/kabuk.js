// Sayfa kabuğu: preloader, menü, tema, dil, geçişler, imleç, bildirim ve asistan (her sayfada ortak)
// Ortak stil önce, sayfanın kendi stili sonra yüklenir: aynı ağırlıktaki kurallarda sayfanınki geçerli olur
import '../../css/temel.css'
import Lenis from 'lenis'
import { dil, dilSec, dilUygula, T, dilDegisince } from '../core/i18n.js'
import { genel, genelAyarla, dinle as depoDinle } from '../core/store.js'
import { ikon, ikonlariKoy } from './ikon.js'
import { belirenler } from './beliren.js'
import { cal, sesSec, acik as sesAcik } from './ses.js'
import '../core/otomasyon.js'
import { komut, ONERI, mikVar, dinle, seslendir } from './asistan.js'
const $ = (s, k = document) => k.querySelector(s),
  kokEl = document.documentElement
export const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches
export const lenis = azHareket
  ? null
  : new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, anchors: true, allowNestedScroll: true })
// Ekranın altında kısa bildirim gösterir, istenirse düğmesiyle
export function bildir(mesaj, dugme) {
  const e = document.createElement('div')
  e.className = 'bildirim'
  e.textContent = T(mesaj)
  if (dugme) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = T(dugme.ad)
    b.onclick = () => {
      dugme.yap()
      e.remove()
    }
    e.append(b)
  }
  const k = $('#bildirimler')
  while (k.children.length > 1) k.firstChild.remove()
  k.append(e)
  setTimeout(
    () => {
      e.classList.add('git')
      setTimeout(() => e.remove(), 400)
    },
    dugme ? 8000 : 3600
  )
}
// Bir dosya inemezse sayfa yine açılır, kullanıcı yeniden deneyebilir
export const tekrarDene = () =>
  bildir(['3D ev yüklenemedi, bağlantını kontrol et.', 'The 3D house could not load, check your connection.'], {
    ad: ['Tekrar dene', 'Try again'],
    yap: () => location.reload()
  })
// İş belirtilen süre boyunca hiç ilerlemezse beklemeyi bırakır. Arka plandaki sekmede geçen süre sayılmaz
export const ilerledikce = (is, sn) =>
  new Promise((oldu, olmadi) => {
    let gecen = 0
    const sayac = setInterval(() => {
      if (document.hidden || ++gecen < sn) return
      clearInterval(sayac)
      olmadi(new Error(`${sn} saniyedir cevap yok`))
    }, 1000)
    is(() => (gecen = 0))
      .then(oldu, olmadi)
      .finally(() => clearInterval(sayac))
  })
// --- Preloader: gerçek yükleme yüzdesi ---
function yukleyici(is) {
  const y = $('#yukleyici'),
    o = $('#y-oran'),
    yollar = y.querySelectorAll('path')
  yollar.forEach(p => p.setAttribute('pathLength', 1))
  let hedef = 0.04,
    p = 0,
    bitti = false,
    ok
  const son = new Promise(r => (ok = r)),
    bas = performance.now(),
    icten = kokEl.classList.contains('gecisle'),
    enaz = azHareket ? 0 : document.body.classList.contains('app-sayfa') ? 200 : icten ? 350 : 700
  try {
    sessionStorage.removeItem('ozd-gecis')
  } catch {
    /* */
  }
  // Yazı tipleri ve ilk ekranın görselleri beklenir. 8 saniyede gelmeyen dosya sayfayı kapalı tutmaz, gelince yerine oturur
  const resim = [...document.images].filter(i => i.loading !== 'lazy' && !i.complete),
    isler = [
      document.fonts.ready,
      ...resim.map(i => new Promise(r => ['load', 'error'].forEach(o => i.addEventListener(o, r, { once: true }))))
    ].map(x => ilerledikce(() => x, 8).catch(() => {}))
  let n = 0
  const taban = is ? 0.1 : 1
  isler.forEach(x =>
    x.then(() => {
      n++
      hedef = Math.max(hedef, (n / isler.length) * taban)
    })
  )
  // 3D ev büyük olduğu için süresine değil ilerlemesine bakılır
  const ev3d =
    is &&
    ilerledikce(
      ilerledi =>
        is(q => {
          ilerledi()
          hedef = Math.max(hedef, 0.1 + q * 0.9)
        }),
      20
    )
  const hep = Promise.all([...isler, ev3d])
    .then(() => (hedef = 1))
    .catch(e => {
      console.error(e)
      hedef = 1
      son.then(tekrarDene)
    })
  hep.then(() => (bitti = true))
  const kare = () => {
    const g = performance.now() - bas,
      ust = enaz ? g / enaz : 1
    p = Math.min(p + Math.max(0.002, (Math.min(hedef, ust) - p) * 0.12), Math.min(hedef, Math.max(ust, 0.01)))
    y.style.setProperty('--p', p.toFixed(3))
    o.textContent = Math.round(p * 100)
    if (bitti && p > 0.995) {
      o.textContent = 100
      y.classList.add('acil')
      kokEl.classList.add('hazir')
      setTimeout(() => y.remove(), 1400)
      setTimeout(ok, azHareket ? 0 : 350)
    } else requestAnimationFrame(kare)
  }
  kare()
  return son
}
// --- Üst menünün camı altındaki bölüme uyar: koyu bölümün üstünde koyu cama döner ---
// Koyu bölümler HTML'de data-koyu="evet" ile işaretlidir. Enerji sayfasındaki gökyüzü saate göre kendi işaretini değiştirir
function menuRengi(ust) {
  const altinda = new Set(),
    bak = () =>
      ust.classList.toggle(
        'koyu',
        [...altinda].some(b => b.dataset.koyu === 'evet')
      )
  const cizgi = new IntersectionObserver(
    l => {
      l.forEach(e => (e.isIntersecting ? altinda.add(e.target) : altinda.delete(e.target)))
      bak()
    },
    { rootMargin: '-5% 0px -94% 0px' }
  )
  const isaret = new MutationObserver(bak)
  document.querySelectorAll('[data-koyu]').forEach(b => {
    cizgi.observe(b)
    isaret.observe(b, { attributeFilter: ['data-koyu'] })
  })
}
// --- Sayfa geçişi: alttan yükselen kemer ---
function gecisler() {
  const g = $('#gecis'),
    yol = $('#gecis-yol')
  let calisiyor
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]')
    if (
      !a ||
      a.target ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      a.origin !== location.origin ||
      a.hasAttribute('download')
    )
      return
    if (a.pathname === location.pathname && a.search === location.search) return
    e.preventDefault()
    if (calisiyor) return
    calisiyor = true
    cal('gecis')
    try {
      sessionStorage.setItem('ozd-gecis', '1')
    } catch {
      /* */
    }
    if (azHareket) return (location.href = a.href)
    g.style.visibility = 'visible'
    const b = performance.now(),
      kare = t => {
        const q = Math.min(1, Math.max(0, (t - b) / 620)),
          k = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2,
          y = 100 - k * 100,
          kem = Math.sin(k * Math.PI) * 34
        yol.setAttribute('d', `M0 100V${y + kem * 0.55}C0 ${y - kem} 100 ${y - kem} 100 ${y + kem * 0.55}V100z`)
        q < 1 ? requestAnimationFrame(kare) : (location.href = a.href)
      }
    requestAnimationFrame(kare)
  })
  addEventListener('pageshow', e => {
    if (e.persisted) {
      calisiyor = false
      g.style.visibility = 'hidden'
    }
  })
}
// --- Gece ve gündüz: araya gün batımı girer ---
let sonGece = genel.gece
// Gündüz ve gece temasını sayfaya uygular
function temaUygula(canli) {
  kokEl.dataset.tema = genel.gece ? 'gece' : 'gunduz'
  $('#btn-tema').setAttribute('aria-checked', genel.gece)
  $('meta[name=theme-color]').content = genel.gece ? '#0b1422' : '#f3ead9'
  if (canli && sonGece !== genel.gece && !azHareket) {
    const e = $('#gunbatimi'),
      i = e.firstChild,
      b = genel.gece
    e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 0 }], { duration: 1900, easing: 'ease-in-out' })
    i.animate(
      [
        { transform: `translate(${b ? '-60%,18vh' : '-40%,96vh'})` },
        { transform: `translate(${b ? '-40%,105vh' : '-60%,12vh'})` }
      ],
      { duration: 1900, easing: 'cubic-bezier(.5,0,.6,1)' }
    )
  }
  sonGece = genel.gece
}
// --- İmleç: yalnızca fare kullanan cihazlarda ---
function imlecKur() {
  const c = $('#imlec')
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || azHareket) return
  let x = -99,
    y = -99,
    a = x,
    b = y
  addEventListener(
    'pointermove',
    e => {
      x = e.clientX
      y = e.clientY
      c.classList.add('var')
      const h = e.target.closest?.('a,button,input,select,label,[data-imlec]'),
        m = e.target.closest?.('[data-imlec]')?.dataset.imlec
      c.classList.toggle('ust-te', !!h)
      imlecYazi(m ? T(m.split('|')) : '')
    },
    { passive: true }
  )
  addEventListener('pointerdown', () => c.classList.add('bas'))
  addEventListener('pointerup', () => c.classList.remove('bas'))
  document.addEventListener('mouseleave', () => c.classList.remove('var'))
  const k = () => {
    a += (x - a) * 0.24
    b += (y - b) * 0.24
    c.style.transform = `translate(${a}px,${b}px)`
    requestAnimationFrame(k)
  }
  k()
}
export function imlecYazi(m) {
  const c = $('#imlec')
  if (!c) return
  if (m) c.firstElementChild.textContent = m
  c.classList.toggle('yazili', !!m)
}
// Defne düğmesini ve sohbet panelini kurar
function asistanKur() {
  const b = $('#btn-asistan'),
    p = $('#asistan')
  b.innerHTML = ikon('mikrofon', 26)
  const ciz = () => {
    p.innerHTML = `<div class="as-ust"><b>${T(['Sesli asistan', 'Voice assistant'])}</b><button class="yuvarlak" type="button" data-k aria-label="${T(['Kapat', 'Close'])}">${ikon('kapat')}</button></div><div class="as-konusma" data-lenis-prevent aria-live="polite"><p class="as-ev">${T(['Komutunu yaz ya da söyle.', 'Type or say a command.'])}</p></div><div class="as-oneri">${ONERI.map(o => `<button type="button">${T(o)}</button>`).join('')}</div><form class="as-form"><label class="gizli" for="as-metin">${T(['Komut', 'Command'])}</label><input id="as-metin" autocomplete="off" placeholder="${T(['Işıkları kapat', 'Turn off the lights'])}">${mikVar ? `<button type="button" data-m aria-label="${T(['Konuş', 'Speak'])}">${ikon('mikrofon', 22)}</button>` : ''}<button aria-label="${T(['Gönder', 'Send'])}">${ikon('ok', 22)}</button></form>`
  }
  const soyle = (m, s) => {
    const k = $('.as-konusma', p),
      q = (c, t) => {
        const e = document.createElement('p')
        e.className = c
        e.textContent = t
        k.append(e)
        k.scrollTop = 1e6
      }
    q('as-ben', m)
    const c = komut(m)
    setTimeout(() => {
      q('as-ev', T(c))
      cal('ac')
      if (s) seslendir(c)
    }, 350)
  }
  const ac = v => {
    p.hidden = !v
    b.setAttribute('aria-expanded', v)
    if (v) {
      if (!p.firstChild) ciz()
      $('input', p).focus({ preventScroll: true })
    } else b.focus({ preventScroll: true })
  }
  b.onclick = () => ac(p.hidden)
  dilDegisince(() => {
    p.innerHTML = ''
    if (!p.hidden) ciz()
  })
  p.addEventListener('click', e => {
    if (e.target.closest('[data-k]')) ac(false)
    const o = e.target.closest('.as-oneri button')
    if (o) soyle(o.textContent)
    if (e.target.closest('[data-m]')) {
      const g = $('input', p)
      b.classList.add('dinliyor')
      dinle({
        yaz: (m, son) => {
          g.value = m
          if (son) {
            g.value = ''
            soyle(m, true)
          }
        },
        bitti: h => {
          b.classList.remove('dinliyor')
          if (h === 'not-allowed')
            bildir(['Mikrofon izni verilmedi, komutu yazabilirsin.', 'No microphone access, you can type instead.'])
        }
      })
    }
  })
  p.addEventListener('submit', e => {
    e.preventDefault()
    const g = $('input', p)
    if (g.value.trim()) soyle(g.value.trim())
    g.value = ''
  })
  p.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      ac(false)
    }
  })
}
// Her sayfanın ortak parçalarını başlatır: menü, dil, tema, ses, sayfa geçişi
export function kabuk({ yukle } = {}) {
  try {
    if (sessionStorage.getItem('ozd-izgara')) import('./izgara.js').then(m => m.izgaraGoster(true))
  } catch {
    /* gizli pencere */
  }
  dilUygula()
  ikonlariKoy()
  temaUygula()
  gecisler()
  imlecKur()
  asistanKur()
  const ust = $('#ust'),
    m = $('#btn-menu'),
    s = $('#btn-ses')
  $('#menu')
    .querySelectorAll('a')
    .forEach((a, i) => a.style.setProperty('--i', i))
  // Telefon menüsü açıkken arkadaki sayfa klavyeye ve ekran okuyucuya kapanır, menü kapanınca odak düğmeye döner
  const arkasi = document.querySelectorAll('.atla, main, footer, #btn-asistan, #asistan')
  const acikMi = () => ust.classList.contains('menu-acik')
  const menuAdi = () =>
    m.setAttribute('aria-label', T(acikMi() ? ['Menüyü kapat', 'Close menu'] : ['Menüyü aç', 'Open menu']))
  const menu = v => {
    ust.classList.toggle('menu-acik', v)
    m.setAttribute('aria-expanded', v)
    menuAdi()
    arkasi.forEach(e => (e.inert = v))
    v ? lenis?.stop() : lenis?.start()
  }
  const menuDegistir = () => {
    menu(!acikMi())
    const hedef = acikMi() ? $('#menu a') : m
    hedef.focus({ preventScroll: true })
  }
  m.onclick = menuDegistir
  addEventListener('keydown', e => e.key === 'Escape' && acikMi() && menuDegistir())
  matchMedia('(min-width:1100px)').addEventListener('change', () => menu(false))
  addEventListener('pageshow', e => e.persisted && menu(false)) // geri tuşuyla dönülen sayfada menü kapalıdır
  dilDegisince(menuAdi)
  const sg = () => {
    s.innerHTML = ikon(sesAcik ? 'ses' : 'sessiz')
    s.setAttribute('aria-pressed', sesAcik)
  }
  sg()
  s.onclick = () => {
    sesSec(!sesAcik)
    sg()
  }
  $('#btn-dil').onclick = () => {
    dilSec(dil === 'en' ? 'tr' : 'en')
    cal('tik')
  }
  $('#btn-tema').onclick = () => {
    genelAyarla({ gece: !genel.gece })
    cal('gecis')
  }
  dilDegisince(() => {
    document.querySelectorAll('[data-b]').forEach(e => e.classList.add('b-gor'))
    belirenler()
  })
  depoDinle((t, v) => {
    if (t === 'genel') temaUygula(true)
    if (t === 'olay') bildir(v.mesaj, v.dugme)
  })
  document.addEventListener('click', e => e.target.closest('button,a,[role=switch]') && cal('tik'))
  let eskiY = scrollY
  const kay = () => {
    ust.classList.toggle('kucuk', scrollY > 30)
    if (Math.abs(scrollY - eskiY) > 6) {
      document.body.classList.toggle('asagi-kayar', scrollY > eskiY && scrollY > 60)
      eskiY = scrollY
    }
  }
  addEventListener('scroll', kay, { passive: true })
  kay()
  menuRengi(ust)
  if (lenis) {
    const k = t => {
      lenis.raf(t)
      requestAnimationFrame(k)
    }
    requestAnimationFrame(k)
  }
  return yukleyici(yukle).then(() => belirenler())
}
