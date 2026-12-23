// İletişim: Konyaaltı haritası, alan alan doğrulanan form ve gönderilince zarfın kapıdan girdiği animasyon
import '../css/sayfa.css'
import '../css/iletisim.css'
import gsap from 'gsap'
import { kabuk, azHareket } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
import { cal } from '../js/ui/ses.js'
const $ = s => document.querySelector(s),
  f = $('#form'),
  hatali = new Set()
const KURAL = {
  ad: v => v.trim().length < 2 && ['Adını en az iki harfle yaz.', 'Enter your name with at least two letters.'],
  eposta: v =>
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) && [
      'E-postayı ad@ornek.com biçiminde yaz.',
      'Write the email like name@example.com.'
    ],
  mesaj: v => v.trim().length < 10 && ['Mesajın en az 10 karakter olsun.', 'Write at least 10 characters.']
}
const bak = a => {
  const e = f.elements[a],
    h = KURAL[a](e.value)
  e.setAttribute('aria-invalid', !!h)
  $(`#${a}-h`).textContent = h ? T(h) : ''
  h ? hatali.add(a) : hatali.delete(a)
  return !h
}
// Doğru dolan alan hemen onaylanır, üstteki çizgi doldukça uzar
const ilerle = () => {
  let n = 0
  for (const a in KURAL) {
    const v = f.elements[a].value,
      t = !!v && !KURAL[a](v)
    f.elements[a].parentElement.classList.toggle('tamam', t)
    n += t
  }
  $('#dolu').style.setProperty('--oran', n / Object.keys(KURAL).length)
}
// Sık yapılan e-posta yazım hataları için öneri
const YAZIM = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'icloud.co': 'icloud.com'
}
// Yaygın yazım hatasını yakalar: gmial.com yerine gmail.com önerir
const onerSor = () => {
  const [ad, alan] = f.elements.eposta.value.trim().toLowerCase().split('@'),
    d = YAZIM[alan],
    b = $('#oneri')
  b.hidden = !d
  if (d) {
    b.textContent = T([`${ad}@${d} mi demek istedin?`, `Did you mean ${ad}@${d}?`])
    b.onclick = () => {
      f.elements.eposta.value = `${ad}@${d}`
      b.hidden = true
      bak('eposta')
      ilerle()
      f.elements.mesaj.focus()
    }
  }
}
for (const a in KURAL) {
  f.elements[a].onblur = () => {
    if (f.elements[a].value) bak(a)
    if (a === 'eposta') onerSor()
  }
  f.elements[a].oninput = () => {
    if (hatali.has(a)) bak(a)
    ilerle()
    if (a === 'mesaj') $('#sayac').textContent = `${f.elements.mesaj.value.length} / 600`
  }
}
dilDegisince(() => {
  for (const a of hatali) bak(a)
  if (!$('#basari').hidden) yaz()
})
// Teşekkür ekranını gönderenin adıyla doldurur
const yaz = () => {
  const ad = f.elements.ad.value.trim().split(' ')[0],
    b = $('#basari')
  b.querySelector('h2').textContent = T([`Teşekkürler, ${ad}.`, `Thank you, ${ad}.`])
  b.querySelector('p').textContent = T([
    'Bu bir okul projesi olduğu için mesaj bir sunucuya gitmez, yalnızca bu ekranda kalır.',
    'This is a school project, so the message is not sent to a server. It stays on this screen.'
  ])
  b.querySelector('button').textContent = T(['Yeni mesaj yaz', 'Write another'])
}
f.onsubmit = e => {
  e.preventDefault()
  const k = Object.keys(KURAL).filter(a => !bak(a))
  if (k.length) {
    f.elements[k[0]].focus()
    k.forEach(a => {
      const p = f.elements[a].parentElement
      p.classList.remove('sallan')
      p.offsetWidth
      p.classList.add('sallan')
    })
    return
  }
  const b = $('#basari')
  b.hidden = false
  f.classList.add('gitti')
  f.querySelectorAll('input,textarea,select,[type=submit]').forEach(x => (x.disabled = true))
  b.innerHTML = `<svg viewBox="0 0 280 240" aria-hidden="true"><path d="M60 236V116a80 80 0 0 1 160 0v120z" fill="#0e1a2b"/><path class="isik" d="M78 236V118a62 62 0 0 1 124 0v118z" fill="#ffcf8f" opacity="0"/><path class="kanat" d="M78 236V118a62 62 0 0 1 124 0v118z" fill="#4a2c1a"/><circle class="kanat" cx="186" cy="168" r="5" fill="#e2c08e"/><g class="zarf"><rect x="90" y="120" width="100" height="66" rx="4" fill="#fbf6ec" stroke="#c79a5e" stroke-width="2"/><path d="M90 186l38-34M190 186l-38-34" stroke="#c79a5e" stroke-width="2"/><path class="kapak" d="M90 122l50 38 50-38z" fill="#f0e3c8" stroke="#c79a5e" stroke-width="2" stroke-linejoin="round"/><circle class="muhur" cx="140" cy="157" r="10" fill="#8a5426"/></g></svg><h2 tabindex="-1" style="font-size:clamp(1.6rem,1.2rem + 1.4vw,2.4rem)"></h2><p></p><button type="button" class="dugme cizgili"></button>`
  yaz()
  cal('gecis')
  b.querySelector('button').onclick = () => {
    f.reset()
    f.classList.remove('gitti')
    b.hidden = true
    f.querySelectorAll(':disabled').forEach(x => (x.disabled = false))
    $('#sayac').textContent = '0 / 600'
    ilerle()
    f.elements.ad.focus()
  }
  const z = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
  z.from('.zarf', { y: -120, opacity: 0, duration: 0.7, ease: 'back.out(1.4)' })
    .from('.kapak', { scaleY: -1, transformOrigin: '50% 0%', duration: 0.5 })
    .from('.muhur', { scale: 0, transformOrigin: 'center', duration: 0.4, ease: 'back.out(3)' })
    .to('.kanat', { scaleX: 0.08, transformOrigin: '100% 50%', duration: 0.7 }, '+=.1')
    .to('.isik', { opacity: 1, duration: 0.5 }, '<.2')
    .to('.zarf', { scale: 0.25, y: 20, opacity: 0, transformOrigin: 'center', duration: 0.8 })
    .to('.kanat', { scaleX: 1, duration: 0.6 })
    .from(
      '#basari h2, #basari p, #basari button',
      { y: 24, opacity: 0, stagger: 0.12, duration: 0.7, ease: 'power3.out' },
      '-=.5'
    )
  if (azHareket) z.progress(1)
  b.querySelector('h2').focus({ preventScroll: true })
}
// --- Harita: çizgiler çizilir, yapılar belirir, iğne düşer; sonra yelkenli körfezde dolaşır ---
const harita = $('#harita'),
  kayik = $('#h-kayik'),
  rota = $('#h-rota'),
  tur = rota.getTotalLength()
const kayikKoy = u => {
  const p = rota.getPointAtLength(u % tur),
    q = rota.getPointAtLength((u + 3) % tur),
    sag = q.x >= p.x
  kayik.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${sag ? 1.5 : -1.5} 1.5)`)
}
kayikKoy(tur * 0.12)
if (!azHareket) harita.classList.add('cizilecek')
kabuk().then(() => {
  if (azHareket) return
  const h = s => harita.querySelectorAll(s)
  gsap
    .timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: () => {
        harita.classList.remove('cizilecek')
        gsap.set(h('*'), { clearProps: 'strokeDashoffset,opacity' })
      }
    })
    .to(h('.h-esyu, .h-derin'), { strokeDashoffset: 0, duration: 2.6 })
    .to(h('.h-kum, .h-cay, .h-bulvar, .h-cadde'), { strokeDashoffset: 0, duration: 1.8 }, 0.3)
    .to(h('.h-ara, .h-yapi, .h-agac, .h-liman'), { opacity: 1, duration: 0.9, stagger: 0.12 }, 1)
    .to(h('.h-ad, .h-dalga, .h-kayik'), { opacity: 1, duration: 0.8, stagger: 0.06 }, 1.4)
    .set(h('.h-ev'), { opacity: 1 }, 1.7)
    .from(h('.h-igne'), { y: -160, duration: 0.9, ease: 'bounce.out' }, 1.7)
    .timeScale(1.8)
  // Yelkenli yalnızca harita ekrandayken yol alır
  let son = 0,
    u = tur * 0.12,
    kare
  const yuru = t => {
    u += Math.min(0.05, (t - son) / 1000) * 15
    son = t
    kayikKoy(u)
    kare = requestAnimationFrame(yuru)
  }
  new IntersectionObserver(([x]) => {
    cancelAnimationFrame(kare)
    if (x.isIntersecting) {
      son = performance.now()
      kare = requestAnimationFrame(yuru)
    }
  }).observe(harita)
})
