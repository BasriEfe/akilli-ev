// Tasarım sayfası: canlı stil rehberi (renk, yazı, bileşen) ve Photoshop dosyaları
import '../css/sayfa.css'
import '../css/tasarim.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { kabuk, azHareket, lenis } from '../js/ui/kabuk.js'
import { T, sayi, dilDegisince } from '../js/core/i18n.js'
import { ikon, IKONLAR } from '../js/ui/ikon.js'
import { izgaraAcik, izgaraGoster } from '../js/ui/izgara.js'
import { cal } from '../js/ui/ses.js'

gsap.registerPlugin(ScrollTrigger)
lenis?.on('scroll', ScrollTrigger.update)
const $ = s => document.querySelector(s)
const degisken = ad => getComputedStyle(document.documentElement).getPropertyValue(ad).trim()

// --- Izgara düğmesi ---
const izgaraBtn = $('#izgara-btn')
function izgaraYaz() {
  const a = izgaraAcik()
  izgaraBtn.setAttribute('aria-pressed', a)
  izgaraBtn.lastElementChild.textContent = T(
    a ? ['Izgarayı kapat', 'Hide the grid'] : ['Izgarayı göster', 'Show the grid']
  )
}
izgaraBtn.onclick = () => {
  izgaraGoster(!izgaraAcik())
  cal('tik')
}
document.addEventListener('izgara', izgaraYaz)

// --- Eskiz ve site karşılaştırması ---
const kiyas = $('#karsilastir'),
  kiyasSurgu = kiyas.querySelector('input')
kiyasSurgu.oninput = () => kiyas.style.setProperty('--k', kiyasSurgu.value + '%')

// --- Renkler: degiskenler.css'teki değerler ---
const RENKLER = [
  ['--lacivert', ['Lacivert', 'Navy'], ['Ana renk', 'Primary']],
  ['--lacivert2', ['Gece mavisi', 'Midnight'], ['Koyu kart', 'Dark card']],
  ['--bronz', ['Bronz', 'Bronze'], ['İkinci renk', 'Secondary']],
  ['--bronz2', ['Açık bronz', 'Light bronze'], ['Gece vurgusu', 'Night accent']],
  ['--tarcin', ['Tarçın', 'Cinnamon'], ['Gündüz vurgusu', 'Day accent']],
  ['--gri', ['Gri', 'Grey'], ['İkincil yazı', 'Muted text']],
  ['--fildisi', ['Fildişi', 'Ivory'], ['Zemin', 'Background']],
  ['--krem', ['Krem', 'Cream'], ['Kart', 'Card']]
]
const renkYaz = () => {
  $('#renk').innerHTML = RENKLER.map(([d, ad, is], i) => {
    const hex = degisken(d).toUpperCase()
    return `<li style="--renk:${hex};--i:${i}"><button type="button" data-hex="${hex}"><i></i><span><b>${T(ad)}</b><code>${hex}</code><small>${T(is)}</small></span><span class="gizli">${T(['kopyala', 'copy'])}</span></button></li>`
  }).join('')
}
$('#renk').onclick = async e => {
  const b = e.target.closest('[data-hex]')
  if (!b) return
  const kod = b.querySelector('code')
  try {
    await navigator.clipboard.writeText(b.dataset.hex)
  } catch {
    return
  }
  cal('tik')
  kod.textContent = T(['Kopyalandı', 'Copied'])
  clearTimeout(b.z)
  b.z = setTimeout(() => {
    kod.textContent = b.dataset.hex
  }, 1400)
}

// --- Yazılar ---
const FONT = [
  ['Marcellus', ['Başlıklar', 'Headings'], 'var(--baslik)', 'normal'],
  ['Cormorant Garamond', ['Vurgu', 'Accent'], 'var(--italik)', 'italic'],
  ['Figtree', ['Metin ve arayüz', 'Text and interface'], 'var(--govde)', 'normal']
]
// [ad, değişken, etiket/sınıf]
const OLCU = [
  ['H1', 'h1'],
  ['H2', 'h2'],
  ['H3', 'h3'],
  [['Büyük metin', 'Lead'], 'p', 'buyuk'],
  [['Gövde', 'Body'], 'p'],
  [['Küçük', 'Small'], 'p', 'kucuk']
]
const ORNEK = ['Kahve hazır', 'Coffee is ready']
let kendi = ''
// Yazı tipleri ve ölçüleri. Değerler ekrandaki gerçek yazıdan okunur
const yaziYaz = () => {
  $('#font').innerHTML = FONT.map(
    ([ad, is, aile, stil]) =>
      `<li style="font-family:${aile};font-style:${stil}"><b aria-hidden="true">Ağ</b><div><span>${ad}</span><small>${T(is)}</small></div></li>`
  ).join('')
  $('#olcu').innerHTML = OLCU.map(
    ([ad, e, s = '']) =>
      `<li><span>${Array.isArray(ad) ? T(ad) : ad}</span><small></small><div class="t-ornek ${e} ${s}"></div></li>`
  ).join('')
  $('#dene').placeholder = T(ORNEK)
  ornekYaz()
  olc()
}
const ornekYaz = () =>
  document.querySelectorAll('.t-ornek').forEach(e => {
    e.textContent = kendi || T(ORNEK)
  })
// Ölçüler ekrandan okunur, pencere değişince güncellenir
function olc() {
  document.querySelectorAll('#olcu li').forEach(l => {
    const s = getComputedStyle(l.querySelector('.t-ornek')),
      aile = s.fontFamily.split(',')[0].replace(/['"]| Variable/g, '')
    l.querySelector('small').textContent =
      `${sayi(parseFloat(s.fontSize), 0)} / ${sayi(parseFloat(s.lineHeight), 0)} px, ${aile}`
  })
}
$('#dene').oninput = e => {
  kendi = e.target.value.trim()
  ornekYaz()
}
new ResizeObserver(olc).observe(document.documentElement)

// --- Bileşenler ---
const DURUM = [
  ['', ['Normal', 'Normal']],
  ['d-uzerinde', ['Üzerinde', 'Hover']],
  ['d-odak', ['Odakta', 'Focus']],
  ['kapali', ['Kapalı', 'Disabled']]
]
// Düğmelerin dört durumu
const dugmeYaz = () => {
  $('#dugmeler').innerHTML = [
    ['', ['Ana düğme', 'Primary']],
    ['cizgili', ['İkinci düğme', 'Secondary']]
  ]
    .map(
      ([s, ad]) =>
        `<h4>${T(ad)}</h4><ul class="t-durum">${DURUM.map(([d, a]) => `<li><button type="button" class="dugme ${s} ${d}"${d === 'kapali' ? ' disabled' : ''}>${T(['Işığı aç', 'Light on'])}</button><small>${T(a)}</small></li>`).join('')}</ul>`
    )
    .join('')
}
// Anahtar, sürgü, onay kutusu ve seçimler
const kumandaYaz = () => {
  $('#kumanda').innerHTML = `
    <div class="t-satir"><span>${T(['Anahtar', 'Switch'])}</span><button type="button" class="anahtar" role="switch" aria-checked="true" aria-label="${T(['Salon ışığı', 'Living room light'])}"><i></i></button><button type="button" class="anahtar" role="switch" aria-checked="false" aria-label="${T(['Mutfak ışığı', 'Kitchen light'])}"><i></i></button></div>
    <label class="t-satir"><span>${T(['Sürgü', 'Slider'])}</span><input type="range" class="surgu-cizgi" min="0" max="100" value="60" style="--d:60%"></label>
    <div class="t-satir"><span>${T(['Onay kutusu', 'Checkbox'])}</span><label class="kutucuk"><input type="checkbox" checked><i>${ikon('tik', 18)}</i>${T(['Bildirim gelsin', 'Notify me'])}</label></div>
    <div class="t-satir"><span>${T(['Seçim', 'Choice'])}</span><div class="cipler" role="group" aria-label="${T(['Hava', 'Weather'])}">${[
      ['Güneşli', 'Sunny'],
      ['Bulutlu', 'Cloudy']
    ]
      .map((a, i) => `<button type="button" aria-pressed="${!i}">${T(a)}</button>`)
      .join('')}</div></div>
    <div class="t-satir"><span>${T(['Bağlantı', 'Link'])}</span><a class="cizgi-link" href="./odalar.html">${T(['Odaları gör', 'See the rooms'])}</a></div>`
}
$('#kumanda').addEventListener('click', e => {
  const a = e.target.closest('.anahtar'),
    c = e.target.closest('.cipler button')
  if (a) {
    const v = a.getAttribute('aria-checked') !== 'true'
    a.setAttribute('aria-checked', v)
    cal(v ? 'ac' : 'kapa')
  }
  if (c) [...c.parentElement.children].forEach(x => x.setAttribute('aria-pressed', x === c))
})
$('#kumanda').addEventListener('input', e => {
  if (e.target.type === 'range') e.target.style.setProperty('--d', e.target.value + '%')
})
// Form alanları ve hata durumu
const formYaz = () => {
  $('#t-form').innerHTML = `
    <div class="alan"><label for="t-1">${T(['Adın', 'Your name'])}</label><input id="t-1" placeholder="${T(['Boş alan', 'Empty field'])}" autocomplete="off"></div>
    <div class="alan tamam"><label for="t-2">${T(['E-posta', 'Email'])}</label><input id="t-2" type="email" value="ad@ornek.com" autocomplete="off"></div>
    <div class="alan"><label for="t-3">${T(['Mesaj', 'Message'])}</label><input id="t-3" value="${T(['Selam', 'Hi'])}" aria-invalid="true" aria-describedby="t-3h" autocomplete="off"><p class="hata" id="t-3h">${T(['Mesajın en az 10 karakter olsun.', 'Write at least 10 characters.'])}</p></div>
    <div class="alan"><label for="t-4">${T(['Oda', 'Room'])}</label><select id="t-4">${[
      ['Salon', 'Living room'],
      ['Mutfak', 'Kitchen']
    ]
      .map(a => `<option>${T(a)}</option>`)
      .join('')}</select></div>`
}
$('#t-form').onsubmit = e => e.preventDefault()
$('#ikonlar').innerHTML = IKONLAR.map(a => `<li data-ad="${a}">${ikon(a, 28)}</li>`).join('')
$('#ikonlar').onpointerover = e => {
  const a = e.target.closest('li')?.dataset.ad
  if (a) $('#ikon-ad').textContent = a
}
const ikonSay = () => {
  $('#ikon-ad').textContent = T([`${IKONLAR.length} adet`, `${IKONLAR.length} in the set`])
}
$('#ikonlar').onpointerleave = ikonSay

// --- 3D evin üç aşaması: sürgü 0 tel kafes, 100 kil modeli, 200 bitmiş hâl ---
const asama = $('#asama'),
  asamaSurgu = $('#asama-surgu'),
  asamaDugme = [...$('#asama-sec').children]
const asamaYaz = v => {
  asama.style.setProperty('--kil', Math.min(100, v) + '%')
  asama.style.setProperty('--son', Math.max(0, v - 100) + '%')
  asama.classList.toggle('kayiyor', v % 100 > 0.5)
  asamaSurgu.style.setProperty('--d', v / 2 + '%')
  asamaDugme.forEach((b, i) => b.setAttribute('aria-pressed', i === Math.round(v / 100)))
}
const asamayaGit = (v, sure = 1.4) =>
  gsap.to(asamaSurgu, {
    value: v,
    duration: azHareket ? 0 : sure,
    ease: 'power2.inOut',
    overwrite: true,
    onUpdate: () => asamaYaz(+asamaSurgu.value)
  })
asamaSurgu.step = 'any'
asamaSurgu.oninput = () => {
  gsap.killTweensOf(asamaSurgu)
  asamaYaz(+asamaSurgu.value)
}
asamaDugme.forEach((b, i) => {
  b.onclick = () => {
    cal('tik')
    asamayaGit(i * 100)
  }
})
asamaYaz(200)

// --- Photoshop dosyaları ---
$('#comp-sec').onclick = e => {
  const b = e.target.closest('button')
  if (!b) return
  ;[...b.parentElement.children].forEach((x, i) => {
    x.setAttribute('aria-pressed', x === b)
    $('#comp').children[i].classList.toggle('gor', x === b)
  })
}
const KATMAN = [
  ['960 Izgara', '960 grid'],
  ['Eskiz (Kurşun Kalem)', 'Sketch (pencil)'],
  ['Masaüstü 960', 'Desktop 960'],
  ['Tablet 768', 'Tablet 768'],
  ['Mobil 390', 'Mobile 390'],
  ['Üst Menü', 'Header'],
  ['Kahraman', 'Hero'],
  ['Başlıklar', 'Headings'],
  ['Canlı Bilgi', 'Live facts'],
  ['Aksiyon', 'Action']
]
const katmanYaz = () => {
  $('#katmanlar').innerHTML = KATMAN.map(x => `<li>${T(x)}</li>`).join('')
}

// Dil ya da ekran değişince bütün bölümleri yeniden yazar
const hepsi = () => {
  izgaraYaz()
  renkYaz()
  yaziYaz()
  dugmeYaz()
  kumandaYaz()
  formYaz()
  ikonSay()
  katmanYaz()
}
hepsi()
dilDegisince(hepsi)

kabuk().then(() => {
  if (azHareket) return
  // Eskiz sayfa açılınca boydan boya siteye dönüşür, kemerler sırayla yükselir
  gsap.fromTo(kiyas, { '--k': '100%' }, { '--k': '50%', duration: 2.2, delay: 0.3, ease: 'power3.inOut' })
  gsap.fromTo(
    '.kemerler i',
    { clipPath: 'inset(100% 0 0 0)' },
    {
      clipPath: 'inset(0% 0 0 0)',
      duration: 1.1,
      stagger: 0.07,
      ease: 'power3.out',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: '.kemerler', start: 'top 78%' }
    }
  )
  // Bölüm ekrana gelince oda tel kafesten bitmiş hâline kadar kendini kurar
  asamaSurgu.value = 0
  asamaYaz(0)
  ScrollTrigger.create({ trigger: asama, start: 'top 62%', once: true, onEnter: () => asamayaGit(200, 4.2) })
  gsap.from('.t-font b', {
    yPercent: 40,
    opacity: 0,
    duration: 1,
    stagger: 0.12,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.t-font', start: 'top 80%' }
  })
  gsap.from('.t-ikon li', {
    opacity: 0,
    scale: 0.4,
    duration: 0.35,
    stagger: { amount: 0.4, from: 'random' },
    ease: 'back.out(2)',
    clearProps: 'all',
    scrollTrigger: { trigger: '.t-ikon', start: 'top 82%' }
  })
})
