// Uygulama tanıtım ve indirme sayfası. Geniş ekranda uygulamanın kendisi telefon çerçevesinde çalışır
// ve sayfa aşağı indikçe anlatılan özelliğin ekranına geçer.
import '../css/panel.css'
import '../css/sayfa.css'
import '../css/uygulama.css'
import { kabuk, azHareket } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
import { ikon } from '../js/ui/ikon.js'
import { kurulum, platform } from '../js/ui/kur.js'

const $ = s => document.querySelector(s),
  B = import.meta.env.BASE_URL
const genis = matchMedia('(min-width: 1000px)')
let uyg
const ac = () => {
  if (genis.matches) uyg ??= import('../js/ui/uyg.js')
}
ac()
genis.addEventListener('change', ac)

// --- Özellikler: [uygulamadaki ekran, görsel, ikon, başlık, açıklama] ---
const OZ = [
  [
    'ev',
    'ev',
    'ev',
    ['Canlı ev planı', 'Live floor plan'],
    [
      'Işığı açık odalar planda parlar. Odaya dokununca ışığı, perdesi ve sıcaklığı gelir.',
      'Lit rooms glow on the plan. Tap one for its light, curtain and temperature.'
    ]
  ],
  [
    'takip/akis',
    'akis',
    'takip',
    ['Takip', 'Monitor'],
    [
      'Evde ne olduysa saatiyle burada. Çalışan cihazların kalan süresi de görünür.',
      'Everything that happened at home, with the time. Running devices show the time left.'
    ]
  ],
  [
    'takip/guvenlik',
    'guvenlik',
    'guvenlik',
    ['Kameralar ve kilit', 'Cameras and lock'],
    ['Üç kamera, alarm modu ve kapı kilidi.', 'Three cameras, the alarm mode and the door lock.']
  ],
  [
    'takip/enerji',
    'enerji',
    'enerji',
    ['Enerji akışı', 'Energy flow'],
    [
      'Güneş, pil ve şebekeden gelen güç, bugünkü tüketim ve tutar.',
      "Power from sun, battery and grid, today's use and cost."
    ]
  ],
  [
    'cihazlar',
    'cihazlar',
    'ara',
    ['Cihaz arama', 'Device search'],
    [
      '54 cihazı adıyla ara ya da yalnızca açık olanları gör.',
      'Search 54 devices by name or see only the ones that are on.'
    ]
  ],
  [
    'otomasyon',
    'otomasyon',
    'otomasyon',
    ['Kendi kuralın', 'Your own rules'],
    [
      'Zil çalarsa koridor ışığı yansın. Kuralı iki seçimle yazarsın.',
      'If the doorbell rings, light the hallway. Two choices make a rule.'
    ]
  ]
]
const ozYaz = () => {
  $('#ozellik').innerHTML = OZ.map(
    ([yol, gorsel, i, ad, metin]) => `<li data-yer="${yol}">
    <a class="u-cerceve" href="./app.html#/${yol}" tabindex="-1" aria-hidden="true"><img class="tema-gun" src="${B}img/uyg/${gorsel}.webp" width="780" height="1520" loading="lazy" alt=""><img class="tema-gece" src="${B}img/uyg/${gorsel}-gece.webp" width="780" height="1520" loading="lazy" alt=""></a>
    <div>${ikon(i, 34)}<h3>${T(ad)}</h3><p>${T(metin)}</p><a class="cizgi-link" href="./app.html#/${yol}">${T(['Uygulamada aç', 'Open in the app'])}</a></div></li>`
  ).join('')
  izle()
}
// Ekranın ortasına gelen özellik parlar, telefon o ekrana geçer
let goz,
  simdi = ''
// Ekranın ortasına gelen özelliği telefonda açar
function izle() {
  goz?.disconnect()
  goz = new IntersectionObserver(
    l =>
      l.forEach(async x => {
        x.target.classList.toggle('orta', x.isIntersecting)
        const y = x.isIntersecting && x.target.dataset.yer
        if (!y || y === simdi || !genis.matches) return
        simdi = y
        const u = await uyg
        if (simdi === y) u?.ekranAc(y)
      }),
    { rootMargin: '-46% 0px -46% 0px' }
  )
  document.querySelectorAll('.u-ozellik li').forEach(e => goz.observe(e))
}
// En başa dönülünce telefon ana ekrana döner
new IntersectionObserver(
  async ([x]) => {
    if (x.isIntersecting && simdi && genis.matches) {
      simdi = ''
      ;(await uyg)?.ekranAc('ev')
    }
  },
  { threshold: 0.7 }
).observe($('.u-metin'))

// --- Kurulum: cihaza göre üç adım, her adım küçük bir çizimle ---
const CIHAZ = {
  ios: ['iPhone, iPad', 'telefon'],
  android: ['Android', 'telefon'],
  bilgisayar: [['Bilgisayar', 'Computer'], 'ekran']
}
const logo =
  '<b class="c-logo"><svg viewBox="0 0 24 24"><path d="M3.500 10 12 4l8.500 6M5.500 9v10.500h13V9M9.500 19.500V15a2.500 2.500 0 0 1 5 0v4.500"/></svg></b>'
const paylas =
  '<svg class="ik" viewBox="0 0 24 24" width="22" height="22"><path d="M12 14V3.500M8 7l4-3.500L16 7M8 10.500H6v10h12v-10h-2"/></svg>'
const AD = ['Akıllı Ev', 'Smart Home']
const sayfa = `<div class="c-sayfa">${logo}<i></i><i class="kisa"></i></div>`
const evEkrani = (sinif = '') =>
  `<div class="c-ev ${sinif}">${'<i></i>'.repeat(5)}<span class="vur-kap">${logo}<small>${T(AD)}</small></span></div>`
const telefon = ic => `<div class="c-telefon" aria-hidden="true">${ic}</div>`
const pencere = ic =>
  `<div class="c-pencere" aria-hidden="true"><div class="c-cubuk"><i></i><i></i><i></i></div>${ic}</div>`
const ADIM = {
  ios: () => [
    [
      T(["Uygulamayı Safari'de aç, Paylaş'a dokun.", 'Open the app in Safari and tap Share.']),
      telefon(
        sayfa + `<div class="c-alt">${ikon('sol', 20)}<span class="vur">${paylas}</span>${ikon('izgara', 20)}</div>`
      )
    ],
    [
      T(["Ana Ekrana Ekle'yi seç.", 'Choose Add to Home Screen.']),
      telefon(
        sayfa +
          `<ul class="c-liste"><li>${T(['Kopyala', 'Copy'])}</li><li>${T(['Okuma Listesine Ekle', 'Add to Reading List'])}</li><li class="vur">${T(['Ana Ekrana Ekle', 'Add to Home Screen'])}${ikon('arti', 18)}</li></ul>`
      )
    ],
    [T(['Akıllı Ev artık ana ekranında.', 'Smart Home is on your home screen.']), telefon(evEkrani())]
  ],
  android: () => [
    [
      T(["Uygulamayı Chrome'da aç, indir düğmesine dokun.", 'Open the app in Chrome and tap Download.']),
      telefon(
        `<div class="c-adres"><u></u></div>${sayfa}<span class="c-dugme vur">${ikon('indir', 18)}${T(['Uygulamayı indir', 'Download'])}</span>`
      )
    ],
    [
      T(["Gelen pencerede Yükle'yi seç.", 'Choose Install in the dialog.']),
      telefon(
        `${sayfa}<div class="c-soru"><p>${T(['Uygulama yüklensin mi?', 'Install app?'])}</p><div>${logo}<span>${T(AD)}</span></div><b class="vur">${T(['Yükle', 'Install'])}</b></div>`
      )
    ],
    [T(['Akıllı Ev artık ana ekranında.', 'Smart Home is on your home screen.']), telefon(evEkrani())]
  ],
  bilgisayar: () => [
    [
      T([
        "Chrome ya da Edge'de adres çubuğundaki yükle simgesine bas.",
        'In Chrome or Edge press the install icon in the address bar.'
      ]),
      pencere(`<div class="c-adres"><u></u><span class="vur">${ikon('indir', 18)}</span></div>${sayfa}`)
    ],
    [
      T(["Yükle'yi seç.", 'Choose Install.']),
      pencere(
        `<div class="c-adres"><u></u></div>${sayfa}<div class="c-soru"><p>${T(['Uygulama yüklensin mi?', 'Install app?'])}</p><div>${logo}<span>${T(AD)}</span></div><b class="vur">${T(['Yükle', 'Install'])}</b></div>`
      )
    ],
    [T(['Akıllı Ev kendi penceresinde açılır.', 'Smart Home opens in its own window.']), pencere(`${evEkrani('dock')}`)]
  ]
}
const NOT = {
  bilgisayar: [
    "Mac'te Safari kullanıyorsan Dosya menüsünden Dock'a Ekle'yi seç.",
    'On a Mac with Safari, choose File, then Add to Dock.'
  ],
  android: [
    "Düğme görünmezse Chrome menüsünden Uygulamayı yükle'yi seç.",
    'If there is no button, choose Install app from the Chrome menu.'
  ]
}
let secili = platform()
// Seçilen cihaza göre kurulum adımlarını yazar
function kurYaz(odak) {
  $('#kur-sekme').innerHTML =
    Object.entries(CIHAZ)
      .map(
        ([k, [ad, i]]) =>
          `<button type="button" role="tab" id="sek-${k}" data-cihaz="${k}" aria-selected="${k === secili}" aria-controls="kur-panel" tabindex="${k === secili ? 0 : -1}">${ikon(i, 22)}${T(ad)}</button>`
      )
      .join('') + '<i aria-hidden="true"></i>'
  $('#kur-adim').innerHTML = ADIM[secili]()
    .map(([metin, cizim], i) => `<li style="--i:${i}">${cizim}<p><b>${i + 1}</b>${metin}</p></li>`)
    .join('')
  $('#kur-panel').setAttribute('aria-labelledby', 'sek-' + secili)
  $('#kur-not').textContent = T(NOT[secili] || '')
  sekmeIsaret()
  if (odak) $('#sek-' + secili).focus()
}
function sekmeIsaret() {
  const a = $('#sek-' + secili)
  $('#kur-sekme > i').style.cssText = `width:${a.offsetWidth}px;transform:translateX(${a.offsetLeft}px)`
}
$('#kur-sekme').addEventListener('click', e => {
  const k = e.target.closest('[data-cihaz]')?.dataset.cihaz
  if (k && k !== secili) {
    secili = k
    kurYaz(true)
  }
})
$('#kur-sekme').addEventListener('keydown', e => {
  const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!y) return
  const l = Object.keys(CIHAZ)
  secili = l[(l.indexOf(secili) + y + l.length) % l.length]
  kurYaz(true)
  e.preventDefault()
})
new ResizeObserver(sekmeIsaret).observe($('#kur-sekme'))
document.fonts.ready.then(sekmeIsaret)

const hepsi = () => {
  ozYaz()
  kurYaz()
}
dilDegisince(hepsi)
hepsi()
kurulum()
kabuk()
if (azHareket) document.querySelectorAll('.u-ozellik li').forEach(e => e.classList.add('orta'))
