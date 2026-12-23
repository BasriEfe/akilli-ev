// Otomasyonlar, ayarlar ve kilit ekranı
import { CIHAZ, ODALAR } from '../core/devices.js'
import { genel, MODLAR } from '../core/store.js'
import { T, dil, depo } from '../core/i18n.js'
import { KURALLAR, KOSUL, HEDEFLER, kuralAcik, kuralSec, kuralSon, kuralEkle, kuralSil } from '../core/otomasyon.js'
import { HAVA, gunesSaati, saatYaz } from '../core/takip.js'
import { acik as sesAcik } from '../ui/ses.js'
import { ikon } from '../ui/ikon.js'
import { baslik, bolum, saatKisa, odaAdi } from './parca.js'
import { sahneDugme, sahneYaz } from './ekran-ev.js'

const anahtarHtml = (ozellik, acik, ad) =>
  `<button type="button" class="anahtar" role="switch" aria-checked="${acik}" ${ozellik} aria-label="${T(ad)}"><i></i></button>`

// --- Otomasyonlar: altı sahne, kurallar ve kural yazma formu ---
export function otomasyonEkrani(e) {
  const secenek = l => l.map(([k, a]) => `<option value="${k}">${T(a)}</option>`).join('')
  e.innerHTML = `${baslik(['Otomasyonlar', 'Automations'], { geri: true })}
    <section><h3>${T(['Sahneler', 'Scenes'])}</h3><div class="sahne-4 altili">${Object.keys(MODLAR).map(sahneDugme).join('')}</div></section>
    <section><h3>${T(['Kurallar', 'Rules'])}</h3><ul class="kurallar"></ul></section>
    <form class="kutu kural-form">
      <h3>${T(['Yeni kural', 'New rule'])}</h3>
      <label>${T(['Ne olursa', 'When'])}<select name="kosul">${secenek(Object.entries(KOSUL).map(([k, v]) => [k, v.ad]))}</select></label>
      <label data-saat hidden>${T(['Saat', 'Time'])}<input type="time" name="saat" value="07:30"></label>
      <label>${T(['Ne yapılsın', 'Then'])}<select name="hedef"><optgroup label="${T(['Sahneler', 'Scenes'])}">${secenek(Object.entries(MODLAR).map(([k, m]) => [k, m.ad]))}</optgroup>${Object.keys(
        ODALAR
      )
        .map(o => {
          const l = HEDEFLER.filter(c => c.oda === o)
          return l.length ? `<optgroup label="${T(ODALAR[o].ad)}">${secenek(l.map(c => [c.id, c.ad]))}</optgroup>` : ''
        })
        .join('')}</select></label>
      <div class="parcali" data-is role="group" aria-label="${T(['İşlem', 'Action'])}" style="--n:2" hidden><button type="button" data-ac="1" aria-pressed="true">${T(['Aç', 'Turn on'])}</button><button type="button" data-ac="0" aria-pressed="false">${T(['Kapat', 'Turn off'])}</button></div>
      <button class="dugme">${ikon('arti', 20)}${T(['Kuralı ekle', 'Add the rule'])}</button>
    </form>`
  const f = e.querySelector('form'),
    ul = e.querySelector('.kurallar')
  function liste() {
    ul.innerHTML = KURALLAR.map(k => {
      const s = kuralSon(k.id)
      return `<li><span class="t-ik">${ikon(k.ikon, 22)}</span><div><b>${T(k.eger)}</b><p>${T(k.yap)}</p><small>${s ? T([`Son çalışma ${gunYaz(s)}`, `Last run ${gunYaz(s)}`]) : T(['Henüz çalışmadı', 'Has not run yet'])}</small></div>${k.ozel ? `<button type="button" class="yuvarlak" data-sil="${k.id}" aria-label="${T(['Kuralı sil', 'Delete the rule'])}">${ikon('kapat', 20)}</button>` : ''}${anahtarHtml(`data-kural="${k.id}"`, kuralAcik(k.id), k.eger)}</li>`
    }).join('')
  }
  const gunYaz = z =>
    (new Date(z).toDateString() === new Date().toDateString()
      ? ''
      : new Date(z).toLocaleDateString(dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' }) + ' ') +
    saatKisa(z)
  const formYaz = () => {
    f.querySelector('[data-saat]').hidden = f.kosul.value !== 'saat'
    f.querySelector('[data-is]').hidden = !!MODLAR[f.hedef.value]
  }
  f.addEventListener('change', formYaz)
  f.addEventListener('submit', x => {
    x.preventDefault()
    kuralEkle({
      kosul: f.kosul.value,
      saat: f.saat.value,
      hedef: f.hedef.value,
      ac: f.querySelector('[data-ac="1"]').getAttribute('aria-pressed') === 'true'
    })
    liste()
    ul.lastElementChild.classList.add('yeni')
    ul.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
  e.addEventListener('click', x => {
    const b = x.target.closest('button')
    if (!b) return
    const d = b.dataset
    if (d.kural) {
      const v = !kuralAcik(d.kural)
      kuralSec(d.kural, v)
      b.setAttribute('aria-checked', v)
    }
    if (d.sil) {
      kuralSil(d.sil)
      liste()
    }
    if (d.ac) f.querySelectorAll('[data-ac]').forEach(q => q.setAttribute('aria-pressed', q === b))
  })
  let son = ''
  const guncelle = () => {
    sahneYaz(e)
    const a = KURALLAR.map(k => kuralSon(k.id)).join()
    if (a !== son) {
      son = a
      liste()
    }
  }
  liste()
  formYaz()
  guncelle()
  return { guncelle }
}

// --- Ayarlar ---
export function ayarEkrani(e, _, { tam }) {
  const s = gunesSaati()
  const ANAHTAR = [
    ['gece', 'ay', ['Gece görünümü', 'Night view'], genel.gece],
    [
      'oto',
      'gunes',
      ['Gün batımında kendiliğinden geceye geç', 'Switch to night at sunset'],
      depo.oku('ozd-oto-gece', '') === '1',
      [`Bugün gün batımı ${saatYaz(s.batis)}`, `Sunset today ${saatYaz(s.batis)}`]
    ],
    ['ses', 'ses', ['Dokunma sesleri', 'Touch sounds'], sesAcik]
  ]
  e.innerHTML = `${baslik(['Ayarlar', 'Settings'], { geri: true })}
    ${tam ? `<button type="button" class="kur-serit" data-kur>${ikon('indir')}<span>${T(['Uygulamayı cihazına kur', 'Install the app on your device'])}</span>${ikon('sag', 20)}</button>` : ''}
    <div>${ANAHTAR.map(([k, i, a, v, alt]) => `<div class="satir"><span>${ikon(i)}<span>${T(a)}${alt ? `<small>${T(alt)}</small>` : ''}</span></span>${anahtarHtml(`data-ayar="${k}"`, v, a)}</div>`).join('')}</div>
    <section><h3>${T(['Dil', 'Language'])}</h3>${bolum(
      'dil',
      dil,
      [
        ['tr', ['Türkçe', 'Türkçe']],
        ['en', ['English', 'English']]
      ],
      ['Dil', 'Language']
    )}</section>
    <section><h3>${T(['Manzaradaki hava', 'Weather in the view'])}</h3>${bolum(
      'hava',
      genel.hava,
      Object.entries(HAVA).map(([k, h]) => [k, h.ad]),
      ['Hava', 'Weather']
    )}</section>
    <div><button type="button" class="satir" data-git="otomasyon"><span>${ikon('otomasyon')}${T(['Sahneler ve otomasyonlar', 'Scenes and automations'])}</span>${ikon('sag', 20)}</button>
    <button type="button" class="satir" data-sifirla><span>${ikon('dondur')}${T(['Evi ilk haline getir', 'Reset the house'])}</span></button>
    <a class="satir" href="./index.html"><span>${ikon('ev')}${T(['Siteye dön', 'Back to the site'])}</span>${ikon('sag', 20)}</a></div>
    <p class="ornek-not">${T(['Bu uygulama bir okul projesidir. Cihazlar ve ölçümler örnek veridir, ayarların yalnızca bu tarayıcıda saklanır.', 'This app is a school project. Devices and readings are sample data, your settings stay in this browser.'])}</p>`
  const guncelle = () => {
    e.querySelector('[data-ayar=gece]').setAttribute('aria-checked', genel.gece)
    e.querySelectorAll('[data-hava]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hava === genel.hava))
  }
  return { guncelle }
}

// --- Kilit ekranı: telefon çerçevesinde ilk açılışta görünür. Yukarı kaydır, dokun ya da Enter ---
export function kilitEkrani(kok, bitti) {
  const B = import.meta.env.BASE_URL,
    duvar = new URL(`${B}img/kule-${genel.gece ? 'gece' : 'gun'}.webp`, document.baseURI)
  const k = document.createElement('div')
  k.className = 'kilit'
  k.style.setProperty('--duvar', `url(${duvar})`)
  k.innerHTML = `<div><p>${new Date().toLocaleDateString(dil === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p><time></time></div>
    <ul><li>${ikon('kilit')}<span>${T(['Giriş kapısı', 'Front door'])}: <span data-oz="kilit"></span></span></li><li>${ikon('enerji')}<span>${T(['Ev şu an', 'The house draws'])} <span data-watt="*"></span>${T([' çekiyor', ''])}</span></li></ul>
    <button type="button" class="kilit-ac">${T(['Açmak için kaydır ya da dokun', 'Swipe or tap to open'])}</button>`
  kok.append(k)
  let b = null
  const ac = () => {
    k.style.transform = ''
    k.classList.add('git')
    setTimeout(() => {
      k.remove()
      bitti()
    }, 520)
  }
  k.onpointerdown = e => {
    if (e.target.closest('button')) return
    b = e.clientY
    k.setPointerCapture(e.pointerId)
    k.style.transition = 'none'
  }
  k.onpointermove = e => {
    if (b !== null) k.style.transform = `translateY(${Math.min(0, e.clientY - b)}px)`
  }
  k.onpointerup = k.onpointercancel = e => {
    if (b === null) return
    const d = b - e.clientY
    b = null
    k.style.transition = ''
    d > 70 || Math.abs(d) < 6 ? ac() : (k.style.transform = '')
  }
  k.querySelector('.kilit-ac').onclick = ac
  return { ac, e: k }
}
export { CIHAZ, odaAdi }
