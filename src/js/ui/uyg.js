// Akıllı Ev uygulaması: üç sekme (Ev, Cihazlar, Takip).
// app.html ve tanıtım sayfasındaki telefon aynı kodu kullanır.
import '../../css/panel.css'
import '../../css/sayfa.css'
import '../../css/uygulama.css'
import '../../css/uyg.css'
import { T, dil, dilSec, dilDegisince, depo, adet, sayi } from '../core/i18n.js'
import { ODALAR, CIHAZLAR, CIHAZ } from '../core/devices.js'
import { durum, genel, genelAyarla, ayarla, dinle, birlikte, geriAl, sifirla, olay, toplamGuc } from '../core/store.js'
import { gunlukDinle, gorulmeyen } from '../core/gunluk.js'
import { otoGece } from '../core/otomasyon.js'
import { bagla, guncelle as baglariYaz } from './bagla.js'
import { ikon } from './ikon.js'
import { sesSec, acik as sesAcik } from './ses.js'
import { evEkrani } from '../uyg/ekran-ev.js'
import { cihazlarEkrani, cihazEkrani } from '../uyg/ekran-cihazlar.js'
import { takipEkrani, akisYaz, kayitUygula } from '../uyg/ekran-takip.js'
import { otomasyonEkrani, ayarEkrani, kilitEkrani } from '../uyg/ekran-diger.js'

const kok = document.querySelector('#uyg')
const tam = document.body.classList.contains('app-sayfa') // uygulamanın kendi sayfası mı, telefon çerçevesi mi
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches

const EKRAN = {
  ev: evEkrani,
  cihazlar: cihazlarEkrani,
  cihaz: cihazEkrani,
  takip: takipEkrani,
  otomasyon: otomasyonEkrani,
  ayar: ayarEkrani
}
const SEKME = [
  ['ev', 'ev', ['Ev', 'Home']],
  ['cihazlar', 'odalar', ['Cihazlar', 'Devices']],
  ['takip', 'takip', ['Takip', 'Monitor']]
]
// Geniş ekranda sol sütuna eklenen iki kısayol
const RAY = [
  ['otomasyon', 'otomasyon', ['Otomasyonlar', 'Automations']],
  ['ayar', 'ayar', ['Ayarlar', 'Settings']]
]
const UST = { cihaz: 'cihazlar', otomasyon: 'ev', ayar: 'ev' } // geri düğmesinin gideceği ekran
// Eski adresler yeni ekranlara gider: yer imleri ve ana ekran kısayolları çalışmaya devam eder
const TAKMA = { odalar: 'ev', guvenlik: 'takip/guvenlik', enerji: 'takip/enerji', bildirim: 'takip/akis', daha: 'ayar' }

function coz(adres) {
  const [a, p] = adres.split('/').filter(Boolean)
  if (!a) return ['ev']
  if (a === 'oda') return coz('ev/' + p)
  if (TAKMA[a]) return TAKMA[a].split('/')
  if (!EKRAN[a] || (a === 'ev' && p && !ODALAR[p]) || (a === 'cihaz' && !CIHAZ[p])) return ['ev']
  return p ? [a, p] : [a]
}

// --- Gezinme ---
let yol = coz(tam || location.hash.startsWith('#/') ? location.hash.slice(2) : ''),
  simdiki = null,
  govde
const yigin = [] // telefon çerçevesinde geri dönüş yolu (tam sayfada tarayıcının geçmişi kullanılır)
let derinlik = 0

// Adresteki yolu değiştirir ve o ekranı açar
function git(adres, { yerine = false } = {}) {
  const yeni = coz(adres)
  if (yeni.join('/') === yol.join('/')) return
  const sekme = SEKME.some(s => s[0] === yeni[0]) && yeni[0] !== yol[0] && !(yeni[0] === 'ev' && yeni[1])
  if (!yerine) {
    yigin.push(yol)
    derinlik++
  }
  yol = yeni
  if (tam) history[yerine ? 'replaceState' : 'pushState'](null, '', '#/' + yol.join('/'))
  goster(sekme ? 'sekme' : 'ileri')
}
function geri() {
  if (!derinlik) return git(yol[0] === 'ev' ? 'ev' : UST[yol[0]] || 'ev', { yerine: true })
  if (tam) return history.back()
  derinlik--
  yol = yigin.pop()
  goster('geri')
}
if (tam) {
  history.replaceState(null, '', '#/' + yol.join('/'))
  addEventListener('hashchange', () => {
    const y = coz(location.hash.slice(2))
    if (y.join('/') === yol.join('/')) return
    derinlik = Math.max(0, derinlik - 1)
    yigin.pop()
    yol = y
    goster('geri')
  })
}

const saat = () =>
  new Date().toLocaleTimeString(dil === 'en' ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit' })
const arac = { git, geri, kok, tam, sonYaz: akisYaz }

// Çerçeve: durum çubuğu, ekran alanı ve sekmeler. Dil değişince baştan kurulur
function cerceve() {
  simdiki?.temizle?.()
  simdiki = null
  const dugme = ([k, i, ad]) =>
    `<button type="button" data-git="${k}" data-sekme="${k}">${ikon(i, 22)}<span>${T(ad)}</span>${k === 'takip' ? '<b class="rozet" hidden></b>' : ''}</button>`
  kok.innerHTML = `
    <div class="u-durum" aria-hidden="true"><time>${saat()}</time><span>${ikon('wifi', 18)}${ikon('pil', 20)}</span></div>
    <div class="ekr" data-lenis-prevent></div>
    <p class="guc-hap" role="status"></p>
    <nav class="sekmeler" aria-label="${T(['Uygulama menüsü', 'App menu'])}">
      <i class="s-iz" aria-hidden="true"></i>${SEKME.map(dugme).join('')}
      ${tam ? `<span class="s-alt"><button type="button" data-asistan>${ikon('mikrofon', 22)}<span>${T(['Sesli asistan', 'Voice assistant'])}</span></button>${RAY.map(dugme).join('')}<a href="./index.html">${ikon('geri', 22)}<span>${T(['Siteye dön', 'Back to the site'])}</span></a></span>` : ''}
    </nav>`
  govde = kok.querySelector('.ekr')
  goster('')
}

// Yola göre doğru ekranı kurar
function goster(yon) {
  const [a, p] = yol
  // Aynı ekranın alt sayfası (oda, takip bölümü): ekran yerinde kalır, yalnızca içeriği değişir
  if (simdiki?.ad === a && simdiki.param) {
    simdiki.param(p)
    simdiki.guncelle?.()
    return isaretle()
  }
  const kur = () => {
    simdiki?.temizle?.()
    const yeni = govde.cloneNode(false)
    govde.replaceWith(yeni)
    govde = yeni // eski dinleyiciler eski ekranla gider
    govde.className = `ekr ekr-${a} ${gecis ? '' : yon}`
    govde.scrollTop = 0
    document.body.dataset.ekran = a
    simdiki = { ad: a, ...EKRAN[a](govde, p, arac) }
    baglariYaz(kok)
    isaretle()
  }
  const gecis = yon && tam && !azHareket && document.startViewTransition && !document.hidden
  if (!gecis) {
    kur()
    if (yon) odakla()
    return
  }
  // Listedeki cihaz görseli, cihaz ekranındaki büyük görsele dönüşür
  const id = a === 'cihaz' ? p : simdiki?.ad === 'cihaz' && sonCihaz,
    kaynak = () => govde.querySelector(`[data-cihaz="${id}"] img, [data-is="${id}"] img, .c-gorsel`)
  sonCihaz = a === 'cihaz' ? p : sonCihaz
  const eski = kaynak()
  if (id && eski) eski.style.viewTransitionName = 'cihaz'
  document.documentElement.dataset.yon = yon
  const g = document.startViewTransition(() => {
    if (eski) eski.style.viewTransitionName = ''
    kur()
    const y = id && kaynak()
    if (y) y.style.viewTransitionName = 'cihaz'
  })
  g.finished.finally(() => {
    delete document.documentElement.dataset.yon
    const y = kaynak()
    if (y) y.style.viewTransitionName = ''
    odakla()
  })
}
let sonCihaz = null
const odakla = () => govde.querySelector('h2')?.focus({ preventScroll: true })

// Seçili sekme ve kaydırılan pirinç iz
function isaretle() {
  const a = UST[yol[0]] && !RAY.some(r => r[0] === yol[0]) ? UST[yol[0]] : yol[0],
    genis = tam && matchMedia('(min-width: 900px)').matches
  const hedef = RAY.some(r => r[0] === a) && !genis ? 'ev' : a
  kok.querySelectorAll('[data-sekme]').forEach(b => {
    const s = b.dataset.sekme === hedef
    s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')
    if (s) {
      const iz = kok.querySelector('.s-iz'),
        n = iz.parentElement.getBoundingClientRect(),
        r = b.getBoundingClientRect(),
        o = n.width / iz.parentElement.offsetWidth || 1
      Object.assign(iz.style, {
        width: b.offsetWidth + 'px',
        height: b.offsetHeight + 'px',
        transform: `translate(${(r.left - n.left) / o}px, ${(r.top - n.top) / o}px)`
      })
    }
  })
  rozet()
}
function rozet() {
  const r = kok.querySelector('.sekmeler .rozet'),
    n = yol[0] === 'takip' ? 0 : gorulmeyen()
  r.hidden = !n
  r.textContent = n
}

// --- Dokunmalar ---
function odayiKapat(o) {
  const kayit = birlikte(() => {
      for (const c of CIHAZLAR)
        if (c.oda === o && 'on' in durum[c.id] && !['guvenlik', 'sensor'].includes(c.tur)) ayarla(c.id, { on: false })
    }),
    n = kayit.n
  olay(
    n
      ? [`${ODALAR[o].ad[0]}: ${n} cihaz kapandı.`, `${ODALAR[o].ad[1]}: ${adet(n, 'device')} off.`]
      : [`${ODALAR[o].ad[0]} zaten kapalı.`, `${ODALAR[o].ad[1]} is already off.`],
    n && { ad: ['Geri al', 'Undo'], yap: () => geriAl(kayit) }
  )
}
kok.addEventListener('click', e => {
  if (e.target.closest('[data-asistan]')) {
    e.stopPropagation()
    document.querySelector('#btn-asistan')?.click()
    return
  }
  if (e.target.closest('[data-geri]')) return geri()
  const g = e.target.closest('[data-git]')
  if (g) {
    navigator.vibrate?.(5)
    return git(g.dataset.git)
  }
  const h = e.target.closest('a[href^="#/"]')
  if (h) {
    e.preventDefault()
    return git(h.getAttribute('href').slice(2))
  }
  const d = e.target.closest('button')?.dataset
  if (!d) return
  if (d.kapat) odayiKapat(d.kapat)
  if (d.alarm) ayarla('alarmpanel', { on: d.alarm !== 'evde', mod: d.alarm })
  if (d.uygula) kayitUygula(d.uygula)
  if (d.dil) dilSec(d.dil)
  if (d.hava) genelAyarla({ hava: d.hava })
  if ('sifirla' in d) {
    const kayit = sifirla()
    olay(['Ev ilk haline döndü.', 'The house is back to its first state.'], {
      ad: ['Geri al', 'Undo'],
      yap: () => geriAl(kayit)
    })
  }
  if (d.ayar === 'gece') genelAyarla({ gece: !genel.gece })
  if (d.ayar === 'ses') {
    sesSec(!sesAcik)
    e.target.closest('button').setAttribute('aria-checked', sesAcik)
  }
  if (d.ayar === 'oto') {
    const v = depo.oku('ozd-oto-gece', '') !== '1'
    depo.yaz('ozd-oto-gece', v ? '1' : '0')
    e.target.closest('button').setAttribute('aria-checked', v)
    if (v) otoGece()
  }
})
addEventListener('ozd-cihaz', e => git('cihaz/' + e.detail))
addEventListener('ozd-oda', e => git('ev/' + e.detail))

// --- Dokunulan cihaz evin anlık gücünü ne kadar değiştirdi? Sekmelerin üstünde kısa bir satır söyler ---
let gucSon = toplamGuc(),
  gucBas = null,
  gucBekle,
  gucGizle,
  dokunma = 0
for (const o of ['pointerdown', 'keydown'])
  kok.addEventListener(
    o,
    () => {
      dokunma = Date.now()
    },
    true
  )
dinle(() => {
  const g = toplamGuc(),
    once = gucSon
  gucSon = g
  if (Date.now() - dokunma > 4000) return // kendi kendine olan değişiklik yazılmaz
  gucBas ??= once
  clearTimeout(gucBekle)
  gucBekle = setTimeout(() => {
    const fark = Math.round(toplamGuc() - gucBas),
      hap = kok.querySelector('.guc-hap')
    gucBas = null
    if (!fark) return
    hap.innerHTML = ikon('enerji', 18)
    hap.append(
      T(
        fark > 0
          ? [`Anlık güç ${sayi(fark)}\u00a0W arttı`, `Power up by ${sayi(fark)}\u00a0W`]
          : [`Anlık güç ${sayi(-fark)}\u00a0W azaldı`, `Power down by ${sayi(-fark)}\u00a0W`]
      )
    )
    hap.classList.add('gor')
    clearTimeout(gucGizle)
    gucGizle = setTimeout(() => hap.classList.remove('gor'), 2200)
  }, 260)
})

// --- Evdeki her değişiklik ekrana yansır ---
let bekle
const tazele = () => {
  cancelAnimationFrame(bekle)
  bekle = requestAnimationFrame(() => {
    simdiki?.guncelle?.()
    rozet()
  })
}
dinle(tazele)
gunlukDinle(tazele)
setInterval(() => {
  if (document.hidden) return
  const s = saat()
  kok.querySelectorAll('.u-durum time, .kilit time').forEach(t => t.textContent !== s && (t.textContent = s))
  simdiki?.sn?.()
}, 1000)
addEventListener('resize', isaretle)

// Dil değişince çerçeve yeniden kurulur, klavye odağı basılan dil düğmesinde kalır
dilDegisince(() => {
  const d = document.activeElement?.dataset?.dil
  cerceve()
  if (d) kok.querySelector(`[data-dil="${d}"]`)?.focus({ preventScroll: true })
})
bagla(kok)
cerceve()
const kilitli = !tam && !location.hash && kok.dataset.kilit !== 'yok'
let kilit = kilitli
  ? kilitEkrani(kok, () => {
      document.body.classList.remove('kilitte')
      kilit = null
    })
  : null
if (kilit) {
  document.body.classList.add('kilitte')
  kilit.e.querySelector('time').textContent = saat()
  baglariYaz(kok)
}

// Tanıtım sayfaları telefondaki ekranı buradan değiştirir
export const ekranAc = (y, secenek) => {
  kilit?.ac()
  git(y, secenek)
}
