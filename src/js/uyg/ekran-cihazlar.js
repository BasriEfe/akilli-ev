// Cihazlar: aramalı ve süzgeçli liste, cihazın kendi ekranı
import { CIHAZLAR, CIHAZ, ODALAR, TURLER, turGrubu } from '../core/devices.js'
import { durum, odaGucu } from '../core/store.js'
import { T, sayi, depo } from '../core/i18n.js'
import { acikCihazlar, cihazGunu, cihazBugun, acikSure } from '../core/takip.js'
import { cihazGunlugu } from '../core/gunluk.js'
import { guncelle as baglariYaz } from '../ui/bagla.js'
import { panelKur } from '../ui/panel.js'
import { ikon } from '../ui/ikon.js'
import { satir, gorsel, saatKisa } from './parca.js'

// --- Yıldızlı cihazlar ---
let yildizli = ['isik-salon', 'perde-salon', 'kahve', 'tv', 'klima-yatak', 'kilit']
try {
  yildizli = JSON.parse(depo.oku('ozd-yildiz', 'null')) || yildizli
} catch {
  /* bozuk kayıt */
}
const yildizSec = id => {
  yildizli = yildizli.includes(id) ? yildizli.filter(x => x !== id) : [...yildizli, id]
  depo.yaz('ozd-yildiz', JSON.stringify(yildizli))
}

// Arama: büyük/küçük harf ve Türkçe karakter farkı gözetmez ("isik" yazınca "Işık" bulunur)
const duz = s =>
  s.toLocaleLowerCase('tr').replace(/[çğıöşüâ]/g, h => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a' })[h])
// Günlük dildeki karşılıkları da bulunur: "lamba", "televizyon", "sıcaklık"
const ES = {
  isik: 'ışık lamba avize',
  perde: 'perde stor',
  iklim: 'sıcaklık ısıtma soğutma hava',
  medya: 'televizyon müzik ses',
  temizlik: 'süpürge çamaşır yıkama',
  guvenlik: 'kapı kamera alarm',
  sensor: 'sensör pil',
  bakim: 'duş ayna',
  bahce: 'çiçek bitki',
  enerji: 'güneş elektrik'
}
const DIZIN = Object.fromEntries(
  CIHAZLAR.map(c => [
    c.id,
    duz([ES[c.tur.replace('2', '')] || '', ...c.ad, ...ODALAR[c.oda].ad, ...TURLER[turGrubu(c.tur)]].join(' '))
  ])
)
const suzgec = { ara: '', cip: 'hepsi' } // ekrandan çıkınca da hatırlanır

const CIP = () => [
  ['hepsi', ['Hepsi', 'All']],
  ['acik', ['Açık olanlar', 'Turned on']],
  ['yildiz', ['Yıldızlı', 'Starred']],
  ...Object.entries(TURLER)
]
// Arama ve süzgece uyan cihazlar
function bul() {
  const acik = suzgec.cip === 'acik' ? new Set(acikCihazlar().map(c => c.id)) : null,
    kelime = duz(suzgec.ara).split(/\s+/).filter(Boolean)
  return CIHAZLAR.filter(c => {
    if (!kelime.every(k => DIZIN[c.id].includes(k))) return false
    if (suzgec.cip === 'hepsi') return true
    if (acik) return acik.has(c.id)
    return suzgec.cip === 'yildiz' ? yildizli.includes(c.id) : turGrubu(c.tur) === suzgec.cip
  })
}

// Cihazlar sekmesi
export function cihazlarEkrani(e, cip) {
  if (cip) suzgec.cip = cip
  e.innerHTML = `
    <header class="e-bas"><h2 tabindex="-1">${T(['Cihazlar', 'Devices'])}</h2><p data-ozet></p></header>
    <div class="ara-kutu">${ikon('ara', 20)}<input type="search" id="u-ara" placeholder="${T(['Cihaz ya da oda ara', 'Search devices or rooms'])}" aria-label="${T(['Cihaz ya da oda ara', 'Search devices or rooms'])}" autocomplete="off" enterkeyhint="search"></div>
    <div class="cipler" role="group" aria-label="${T(['Süzgeç', 'Filter'])}">${CIP()
      .map(([k, a]) => `<button type="button" class="cip" data-cip="${k}">${T(a)}</button>`)
      .join('')}</div>
    <div class="cihaz-grup" aria-live="polite"></div>`
  const g = e.querySelector('.cihaz-grup'),
    ara = e.querySelector('#u-ara')
  ara.value = suzgec.ara
  let son = ''
  // Cihazları odalarına göre dizer
  function liste() {
    const l = bul(),
      anahtar = l.map(c => c.id).join()
    e.querySelectorAll('[data-cip]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cip === suzgec.cip))
    if (anahtar !== son) {
      son = anahtar
      g.innerHTML =
        Object.keys(ODALAR)
          .map(o => {
            const k = l.filter(c => c.oda === o)
            if (!k.length) return ''
            return `<section><button type="button" class="grup-bas" data-git="ev/${o}"><h3>${T(ODALAR[o].ad)}</h3><span data-oda-w="${o}"></span>${ikon('sag', 18)}</button><ul class="liste">${k.map(satir).join('')}</ul></section>`
          })
          .join('') || `<p class="bos">${T(['Bu aramaya uyan cihaz yok.', 'No device matches this search.'])}</p>`
      baglariYaz(g)
    }
    olcum()
  }
  const olcum = () => {
    const n = acikCihazlar().length
    e.querySelector('[data-ozet]').textContent = T([
      `${CIHAZLAR.length} cihaz, ${n} açık`,
      `${CIHAZLAR.length} devices, ${n} on`
    ])
    g.querySelectorAll('[data-oda-w]').forEach(b => (b.textContent = sayi(odaGucu(b.dataset.odaW)) + ' W'))
  }
  ara.oninput = () => {
    suzgec.ara = ara.value
    liste()
  }
  e.querySelector('.cipler').onclick = x => {
    const c = x.target.closest('[data-cip]')?.dataset.cip
    if (c) {
      suzgec.cip = c
      liste()
      e.scrollTo({ top: 0 })
    }
  }
  liste()
  e.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  // Süzgeç "açık olanlar" ise kapatılan cihaz listeden düşer, diğerlerinde liste yerinde kalır
  return { guncelle: () => (suzgec.cip === 'acik' ? liste() : olcum()) }
}

// --- Cihazın kendi ekranı ---
export function cihazEkrani(e, id, { sonYaz }) {
  const c = CIHAZ[id],
    gun = cihazGunu(id),
    en = Math.max(...gun),
    saat = new Date().getHours()
  e.innerHTML = `
    <div class="c-kapak">
      <button type="button" class="yuvarlak" data-geri aria-label="${T(['Geri', 'Back'])}">${ikon('geri')}</button>
      ${gorsel(id, 'class="c-gorsel"')}
      <button type="button" class="yuvarlak c-yildiz" aria-label="${T(['Yıldızla', 'Star'])}">${ikon('yildiz')}</button>
    </div>
    <div class="c-ayar">
      <div class="c-panel"></div>
      <p class="c-sure" hidden></p>
    </div>
    <div class="c-bilgi">
      ${
        en
          ? `<section class="kutu c-gun"><div class="baslik-satir"><h3>${T(['Bugün', 'Today'])}</h3><b data-kwh></b></div>
        <div class="saatler" role="img" aria-label="${T(['Saat saat elektrik tüketimi', 'Electricity use by hour'])}">${gun.map((v, h) => `<i style="--h:${Math.max(3, (v / en) * 100).toFixed(1)}%;--i:${h}" class="${h === saat ? 'simdi' : h > saat ? 'sonra' : ''}"></i>`).join('')}</div>
        <div class="saat-ad" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></section>`
          : ''
      }
      <section class="c-gecmis"><h3>${T(['Son hareketler', 'Recent activity'])}</h3><ul class="akis-liste"></ul></section>
      <a class="satir" href="./index.html#oda=${c.oda}&cihaz=${id}"><span>${ikon('kus')}${T(['3D evde göster', 'Show in the 3D house'])}</span>${ikon('sag', 20)}</a>
    </div>`
  const panel = panelKur(e.querySelector('.c-panel'), id, { kisa: 3 }),
    y = e.querySelector('.c-yildiz')
  const yildizYaz = () => y.setAttribute('aria-pressed', yildizli.includes(id))
  yildizYaz()
  y.onclick = () => {
    yildizSec(id)
    yildizYaz()
  }
  // Açık ve kapalı durumları yeniler
  function guncelle() {
    const s = acikSure(id),
      p = e.querySelector('.c-sure'),
      l = cihazGunlugu(id).slice(0, 5)
    p.hidden = !s
    if (s) p.textContent = `${saatKisa(durum[id].acildi)}, ${T(s)}`
    const k = e.querySelector('[data-kwh]')
    if (k) k.textContent = `${sayi(cihazBugun(id), 2)} kWh`
    e.querySelector('.c-gecmis').hidden = !l.length
    sonYaz(e.querySelector('.akis-liste'), 5, l)
  }
  guncelle()
  return { guncelle, sn: guncelle, temizle: panel }
}
