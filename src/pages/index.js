// Ana sayfa: çizimden gerçeğe, kuleden eve, kuş bakışından odaya
import '../css/ana.css'
import '../css/bolumler.css'
import { kabuk, lenis, bildir, azHareket, imlecYazi, tekrarDene, ilerledikce } from '../js/ui/kabuk.js'
import { T, dilDegisince, depo } from '../js/core/i18n.js'
import { ODALAR, CIHAZLAR, CIHAZ } from '../js/core/devices.js'
import { ikon, odaIkon } from '../js/ui/ikon.js'
import { cihazAc, cihazKapat, cihazEkranKur, ekranAcik } from '../js/ui/cihazekran.js'
import { cal } from '../js/ui/ses.js'
import { telefonSahnesi } from '../js/ana/telefon.js'
import { gunBolumu } from '../js/ana/gun.js'
import { dalisBolumu } from '../js/ana/dalis.js'
import { durumBolumu } from '../js/ana/durum.js'
const $ = s => document.querySelector(s),
  kok = document.documentElement
const dokun = matchMedia('(pointer:coarse)').matches
let ev,
  ilerleme = 0,
  cizim
const bolum = $('#deneyim'),
  sahne = $('#sahne')
// Kaydırma durakları: kuş bakışına varış, telefona giriş ve telefondaki son ekran
const durak = { kus: 0, tel: 0, son: 0 }
const durakOlc = () => {
  durak.kus = kok.classList.contains('webgl-yok') ? 0 : $('#is-kus').offsetTop
  durak.tel = $('#is-tel').offsetTop - ($('#is-kus').offsetTop - durak.kus)
  durak.son = bolum.offsetHeight - innerHeight
}
const kusY = () => bolum.offsetTop + durak.kus
// Önce yükleme ekranı boyansın, 3D motoru ondan sonra insin ve kurulsun
await new Promise(r => {
  requestAnimationFrame(() => setTimeout(r))
  setTimeout(r, 250)
})
const [Ev, Cizim] = await ilerledikce(
  () =>
    Promise.all([
      import('../js/three/sahne.js').then(m => m.Ev),
      import('../js/three/cizim.js').then(m => m.Cizim)
    ]),
  20
).catch(e => {
  console.error(e)
  setTimeout(tekrarDene, 2500)
  return []
})
// 3D açılamazsa ya da inmezse kulenin sabit görseli gösterilir, sayfanın geri kalanı aynen çalışır
function sabitGorsel() {
  console.info('3D açılamadı, sabit görsel gösteriliyor')
  if (ev) ev.durdur = true
  ev = undefined
  $('#yedek').hidden = false
  $('#ev').hidden = true
  $('#ic-yukle').remove()
  kok.classList.remove('cizimde')
  kok.classList.add('webgl-yok')
}
try {
  ev = new Ev($('#ev'))
} catch {
  sabitGorsel()
}
if (ev) ev.sakin = azHareket
durakOlc()
// --- Kuş bakışı oda etiketleri ve oda değiştirme düğmeleri ---
const etiket = {},
  hudOda = {}
for (const o in ODALAR) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'etiket'
  b.onclick = () => odaAc(o)
  b.onpointerenter = b.onfocus = () => vurgula(o)
  b.onpointerleave = b.onblur = () => vurgula(null)
  $('#etiketler').append(b)
  etiket[o] = b
  const c = document.createElement('button')
  c.type = 'button'
  c.onclick = () => odaAc(o)
  $('#hud-oda').append(c)
  hudOda[o] = c
}
// Oda gezisindeki düğmeleri ve adı yazar
const odaYaz = () => {
  for (const o in ODALAR) {
    etiket[o].innerHTML = `${ikon(odaIkon(o), 20)}<span>${T(ODALAR[o].kisa || ODALAR[o].ad)}</span>`
    hudOda[o].innerHTML = ikon(odaIkon(o), 22) + `<span>${T(ODALAR[o].ad)}</span>`
  }
  $('#hud-not').textContent = dokun
    ? T(['Bakmak için sürükle, cihaza dokun', 'Drag to look, tap a device'])
    : T(['Bakmak için sürükle, yürümek için WASD, cihaza tıkla', 'Drag to look, WASD to walk, click a device'])
  noktalariKur()
}
function vurgula(o) {
  if (!ev || ev.oda) return
  ev.vurguOda = o
  for (const i in etiket) etiket[i].classList.toggle('secili', i === o)
  sahne.style.cursor = o ? 'pointer' : ''
}
// --- Odaya giriş / çıkış ---
let odada = null
// Kamerayı odaya indirir
async function odaAc(o, aninda) {
  if (!ev?.icHazir || ev.gecisK) return
  vurgula(null)
  const ilk = !odada
  odada = o
  kok.classList.add('iceride')
  lenis?.stop()
  document.body.style.overflow = 'hidden'
  if (ilk) scrollTo(0, kusY())
  cal('gecis')
  noktalariKur(true)
  for (const i in hudOda) hudOda[i].setAttribute('aria-pressed', i === o)
  hudOda[o].scrollIntoView({ block: 'nearest', inline: 'center' })
  const h = new URLSearchParams(location.hash.slice(1))
  h.set('oda', o)
  h.delete('cihaz')
  history.replaceState(null, '', '#' + h)
  if (!ilk) {
    $('#kararma').animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], {
      duration: azHareket ? 1 : 620
    })
    await new Promise(r => setTimeout(r, azHareket ? 0 : 260))
  }
  ev.hizli = aninda || azHareket
  await ev.odayaGir(o)
  $('#hud').hidden = false
  noktalariKur()
  $('#oda-baslik').textContent = T(ODALAR[o].ad)
  $('#oda-baslik').classList.add('gor')
  clearTimeout(odaAc.z)
  odaAc.z = setTimeout(() => $('#oda-baslik').classList.remove('gor'), 2400)
}
// Kuş bakışına döner
async function kus() {
  if (!odada || ev.gecisK) return
  jiroKapat()
  $('#hud').hidden = true
  noktalariKur(true)
  cal('gecis')
  await ev.kusaDon()
  const o = odada
  odada = null
  kok.classList.remove('iceride')
  document.body.style.overflow = ''
  lenis?.start()
  history.replaceState(null, '', location.pathname)
  etiket[o].focus({ preventScroll: true })
}
$('#btn-kus').onclick = kus
// Görünür yol: tek dokunuşla kuş bakışına, oradan da sitenin devamına
const kay = (y, s) =>
  lenis
    ? lenis.scrollTo(y, { duration: s, easing: t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) })
    : scrollTo({ top: y })
$('#btn-gez').onclick = () => kay(kusY(), 4.6)
$('#btn-devam').onclick = () => kay(bolum.offsetTop + durak.tel + (durak.son - durak.tel) * 0.06, 2.6)
// Telefon sahnesi: ev küçülür, uygulamaya dönüşür
const telefon = telefonSahnesi({
  ev,
  azHareket,
  kaydirAdima: i => kay(bolum.offsetTop + durak.tel + ((durak.son - durak.tel) * (i + 0.4)) / telefon.adimSayisi, 1.1)
})
// Telefondaki "3D evde gör" bağlantısı bu sayfadaki eve götürür
$('#tel').addEventListener(
  'click',
  e => {
    const o = e.target.closest('a[href*="index.html#oda="]')?.href.split('oda=')[1]
    if (o && ev?.icHazir) {
      e.preventDefault()
      e.stopPropagation()
      dispatchEvent(new CustomEvent('ozd-oda', { detail: o.split('&')[0] }))
    }
  },
  true
)
addEventListener('ozd-oda', e => {
  if (ekranAcik()) cihazKapat()
  konumla()
  odaAc(e.detail)
})
// --- Cihaz noktaları: klavyeyle de gezilebilir ---
let nokta = []
// Odadaki cihazların üstüne dokunulacak noktaları koyar
function noktalariKur(bos) {
  const k = $('#noktalar')
  k.innerHTML = ''
  nokta = []
  if (bos || !odada || !ev?.icHazir) return
  for (const c of CIHAZLAR.filter(c => c.oda === odada)) {
    const d = ev.daire.cihaz[c.id]
    if (!d) continue
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'nokta'
    b.innerHTML = `<i></i><span>${T(c.ad)}</span>`
    b.onclick = () => ac(c.id)
    k.append(b)
    nokta.push({ b, d, v: d.merkez.clone(), id: c.id })
  }
}
// Cihaza yaklaşır ve ekranını açar
function ac(id, kiyafet) {
  const d = ev.daire.cihaz[id],
    q = ev.ekranaYansit(d.merkez),
    m = ev.kam.position.distanceTo(d.merkez),
    boy = (Math.max(d.boyut.x, d.boyut.y, d.boyut.z) / m / (2 * Math.tan((ev.kam.fov * Math.PI) / 360))) * ev.h
  ev.yavas = true
  jiroKapat()
  cihazAc(id, {
    kaynak: { x: q.x, y: q.y, boy },
    kiyafet,
    kapaninca: () => {
      ev.yavas = false
    }
  })
}
// --- Kaydırma ---
const alt = [...document.querySelectorAll('.altyazi p')].map(p => ({ p, a: p.dataset.a.split(',').map(Number) }))
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Kaydırma konumunu okur: kuleye yaklaşma, eve giriş ve telefona geçiş hep buradan yönetilir
function oku() {
  const y = -bolum.getBoundingClientRect().top
  // Kuş bakışında kısa bir durak vardır, ardından ev telefona girer
  const esik = innerHeight * 0.16,
    q = odada ? 0 : Math.min(1, Math.max(0, (y - durak.kus - esik) / (durak.tel - durak.kus - esik)))
  // 3D yoksa sabit görselden doğrudan telefona geçilir
  ilerleme = durak.kus ? Math.min(1, Math.max(0, y / durak.kus)) : Math.min(0.9, q * 2)
  if (ev && !odada) ev.p = ilerleme
  const a = ss(0, 0.13, ilerleme)
  sahne.style.setProperty('--ayr', a.toFixed(4))
  for (const {
    p,
    a: [x, y]
  } of alt) {
    const o = ss(x, x + 0.035, ilerleme) * (1 - ss(y - 0.03, y, ilerleme))
    p.style.opacity = o
    p.style.transform = `translateY(${(1 - ss(x, x + 0.05, ilerleme)) * 40 - ss(y - 0.04, y, ilerleme) * 40}px)`
    p.style.filter = o > 0.98 ? '' : `blur(${(1 - o) * 8}px)`
    p.style.visibility = o < 0.01 ? 'hidden' : 'visible'
  }
  telefon.kaydir(
    q,
    Math.min(telefon.adimSayisi - 1, Math.floor(((y - durak.tel) / (durak.son - durak.tel)) * telefon.adimSayisi))
  )
  $('#ipucu').classList.toggle('yok', ilerleme > 0.03)
  $('#ic-yukle')?.classList.toggle('gor', ilerleme > 0.2 && q < 0.1)
  $('#acilis').classList.toggle('kapali', ilerleme > 0.06)
  kok.classList.toggle('kusta', ilerleme > 0.93 && q < 0.02)
  kok.classList.toggle('gecti', y > durak.son + innerHeight * 0.6)
  if (ilerleme > 0.5) telefon.yukle()
}
addEventListener('scroll', oku, { passive: true })
addEventListener('resize', () => {
  durakOlc()
  oku()
})
const konumla = () => {
  const y = kusY()
  lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y)
  oku()
  if (ev) {
    ev.p = ev.ph = 1
  }
}
// Her karede etiket ve nokta konumları
function kare() {
  telefon.kare()
  const kusta = ilerleme > 0.93 && ev.ph > 0.9 && !ev.q && !odada && !ev.gecisK && !ev.oda
  $('#etiketler').classList.toggle('var', kusta)
  if (kusta)
    for (const o in etiket) {
      const k = ODALAR[o].kutu,
        q = ev.ekranaYansit(
          ev.kusBak.clone().set(o === 'koridor' && ev.dik ? -10.4 : (k[0] + k[1]) / 2, 0.6, (k[2] + k[3]) / 2)
        )
      etiket[o].style.transform = `translate(-50%,-50%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`
    }
  if (nokta.length)
    for (const n of nokta) {
      const q = ev.ekranaYansit(n.v),
        m = ev.kam.position.distanceTo(n.v)
      n.b.classList.toggle('yok', !q.on)
      if (q.on)
        n.b.style.transform = `translate(-50%,-50%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${Math.max(0.8, Math.min(1.1, 3.4 / m)).toFixed(3)})`
    }
}
// --- Fare, dokunma, klavye ---
function girdiler() {
  const c = $('#ev')
  let bas,
    son,
    uz = 0,
    parmak = null
  c.addEventListener('pointerdown', e => {
    if (parmak !== null) return
    parmak = e.pointerId
    bas = son = [e.clientX, e.clientY]
    uz = 0
    if (odada) c.setPointerCapture(e.pointerId)
  })
  c.addEventListener('pointermove', e => {
    ev.fareX = (e.clientX / innerWidth) * 2 - 1
    ev.fareY = (e.clientY / innerHeight) * 2 - 1
    if (bas && e.pointerId === parmak) {
      uz += Math.abs(e.clientX - son[0]) + Math.abs(e.clientY - son[1])
      if (odada) ev.cevir(e.clientX - son[0], e.clientY - son[1])
      son = [e.clientX, e.clientY]
      return
    }
    if (e.pointerType !== 'mouse') return
    if (odada && !ev.gecisK) {
      const v = ev.cihazBul(e.clientX, e.clientY)
      for (const n of nokta) n.b.classList.toggle('secili', n.id === v?.id)
      c.style.cursor = v ? 'pointer' : 'grab'
      imlecYazi(v ? T(CIHAZ[v.id].ad) : '')
    } else if (ilerleme > 0.93) vurgula(ev.odaBul(e.clientX, e.clientY))
  })
  const birak = e => {
    if (e.pointerId !== parmak) return
    parmak = null
    const t = e.type === 'pointerup' && uz < 8
    bas = null
    if (!t || ev.gecisK) return
    if (odada) {
      const v = ev.cihazBul(e.clientX, e.clientY)
      if (v) return ac(v.id, v.kiyafet)
      const z = ev.zeminBul(e.clientX, e.clientY)
      if (z) yuruHedef(z)
    } else if (ilerleme > 0.93) {
      const o = ev.odaBul(e.clientX, e.clientY)
      if (o) odaAc(o)
    }
  }
  c.addEventListener('pointerup', birak)
  c.addEventListener('pointercancel', birak)
  c.addEventListener('pointerleave', () => {
    imlecYazi('')
    if (!odada) vurgula(null)
  })
  // Yerde boş bir noktaya tıklayınca oraya yürür
  function yuruHedef(z) {
    const g = ev.gozH,
      dx = z.x - g.x,
      dz = z.z - g.z,
      u = Math.hypot(dx, dz),
      n = Math.ceil(u / 0.35)
    let s = 0
    for (let i = 1; i <= n; i++) {
      if (!ev.bosMu(g.x + (dx * i) / n, g.z + (dz * i) / n)) break
      s = i
    }
    if (s) {
      g.x += (dx * s) / n
      g.z += (dz * s) / n
      cal('tik')
    }
  }
  addEventListener('keydown', e => {
    if (!odada || ekranAcik() || e.target.matches('input,textarea') || !ev || ev.gecisK) return
    const k = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] }[e.code]
    if (k) {
      ev.yuru(...k)
      e.preventDefault()
    }
    if (e.code === 'ArrowLeft') ev.yawH += 0.18
    if (e.code === 'ArrowRight') ev.yawH -= 0.18
    if (e.key === 'Escape') kus()
  })
  $('#noktalar').addEventListener('focusin', e => {
    const n = nokta.find(n => n.b === e.target)
    if (n && n.b.matches(':focus-visible')) {
      const d = n.v.clone().sub(ev.gozH)
      ev.yawH = Math.atan2(-d.x, -d.z)
      ev.pitchH = Math.atan2(d.y, Math.hypot(d.x, d.z))
    }
  })
}
// --- Jiroskop: telefonu çevirerek bak ---
const jb = $('#btn-jiro')
if (dokun && 'DeviceOrientationEvent' in window) jb.hidden = false
let jf
function jiroKapat() {
  if (jf) removeEventListener('deviceorientation', jf)
  jf = null
  jb.setAttribute('aria-pressed', false)
}
jb.onclick = async () => {
  if (jf) return jiroKapat()
  try {
    if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted')
      throw 0
  } catch {
    return bildir([
      'Hareket izni verilmedi, sürükleyerek bakabilirsin.',
      'Motion access was declined, you can drag to look.'
    ])
  }
  let o
  jf = e => {
    if (e.alpha === null) return
    const a = (e.alpha * Math.PI) / 180,
      b = ((e.beta - 90) * Math.PI) / 180
    if (o) {
      let d = a - o[0]
      if (d > Math.PI) d -= 2 * Math.PI
      if (d < -Math.PI) d += 2 * Math.PI
      ev.yawH += d
      ev.pitchH = Math.max(-1.1, Math.min(1, ev.pitchH + b - o[1]))
    }
    o = [a, b]
  }
  addEventListener('deviceorientation', jf)
  jb.setAttribute('aria-pressed', true)
}
// --- Alt bölümler ---
gunBolumu({ azHareket, git: y => kay(y, 1.2), evdeGor: () => (lenis ? kay(kusY(), 1.8) : konumla()) })
dalisBolumu({ azHareket })
durumBolumu({ azHareket })
dilDegisince(odaYaz)
odaYaz()
cihazEkranKur()
// --- Açılış ---
$('#btn-atla').onclick = () => cizim?.atla()
// Açılış: beyaz sayfada kurşun kalem çizimi, sonra gerçek görüntü
async function girisOyna() {
  $('#btn-atla').hidden = false
  kok.classList.add('cizimde')
  lenis?.stop()
  document.body.style.overflow = 'hidden'
  cizim = new Cizim(ev)
  ev.durdur = false
  ev.ayar()
  await cizim.oyna(a => {
    if (a === 'basla') kok.classList.add('cizildi')
    if (a === 'boya') {
      cal('gecis')
      kok.classList.add('boyaniyor')
    }
    if (a === 'bitti') {
      kok.classList.add('sahnede')
      $('#btn-atla').hidden = true
    }
  })
  cizim = null
  $('#btn-atla').hidden = true
  kok.classList.remove('cizimde', 'boyaniyor')
  lenis?.start()
  document.body.style.overflow = ''
  depo.yaz('ozd-giris', '1')
}
$('#btn-tekrar').onclick = async () => {
  if (!ev) return
  lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0)
  ev.p = ev.ph = 0
  kok.classList.remove('sahnede')
  oku()
  await girisOyna()
}
const hedef = new URLSearchParams(location.hash.slice(1)),
  hOda = CIHAZ[hedef.get('cihaz')]?.oda || hedef.get('oda')
let goruldu = false
try {
  goruldu = sessionStorage.getItem('ozd-giris') === '1'
  sessionStorage.setItem('ozd-giris', '1')
} catch {
  /* */
}
const girisVar = ev && !ODALAR[hOda] && !azHareket && !goruldu && scrollY < 80
if (girisVar) {
  history.scrollRestoration = 'manual'
  scrollTo(0, 0)
  kok.classList.add('cizimde')
}
oku()
if (ev) {
  girdiler()
  ev.sonraki.push(kare)
}
// Önce kule ve manzara gelir, daire arkadan kurulur. Doğrudan bir odaya gelindiyse hepsi beklenir
const dogrudan = !!ODALAR[hOda]
let girisBitti
const girisSonu = new Promise(r => (girisBitti = r)),
  ic = $('#ic-yukle')
const icYaz = q => {
  ic.firstElementChild.style.setProperty('--p', q)
  ic.lastElementChild.textContent =
    T(['Ev hazırlanıyor', 'Preparing the house']) + ` ${T([`%${Math.round(q * 100)}`, `${Math.round(q * 100)}%`])}`
  if (q >= 1) ic.remove()
}
let evGeldi = false
const on = kabuk({
  yukle:
    ev &&
    (async i => {
      if (girisVar) ev.p = ev.ph = 0
      if (dogrudan) {
        await ev.yukle(i)
        evGeldi = true
        ic.remove()
        return
      }
      await ev.yukleDis(i)
      evGeldi = true
      ev.yukleIc(icYaz, girisSonu).catch(e => {
        console.error(e)
        ic.remove()
        tekrarDene()
      })
      if (girisVar) {
        ev.durdur = true
        ev.ayar()
      }
    })
})
on.then(async () => {
  if (ev && !evGeldi) {
    sabitGorsel()
    durakOlc()
    oku()
  }
  if (ev && !girisVar) ev.durdur = false
  if (ev && girisVar) {
    await girisOyna()
    girisBitti()
  } else {
    girisBitti()
    ev?.ayar()
    kok.classList.add('sahnede')
    if (ev && ODALAR[hOda]) {
      konumla()
      await odaAc(hOda, true)
      const c = hedef.get('cihaz')
      if (CIHAZ[c]) ac(c)
    }
  }
})
if (import.meta.env.DEV) window.ev = ev
