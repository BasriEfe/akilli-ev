// Ana ekran: evin tek bakışta durumu. Üstte cümle, altında canlı plan, çalışanlar ve dört büyük sahne.
import { CIHAZ, ODALAR } from '../core/devices.js'
import { durum, genel, MODLAR, modSayisi, toplamGuc } from '../core/store.js'
import { T, dil, sayi, depo, adet } from '../core/i18n.js'
import { evCumlesi, calisanlar, sureYaz, bugun } from '../core/takip.js'
import { gorulmeyen } from '../core/gunluk.js'
import { ikon } from '../ui/ikon.js'
import { planHtml, planGuncelle, planYaklas } from './plan.js'
import { altSayfa } from './altsayfa.js'
import { bolum, saatKisa } from './parca.js'

const SAHNE = ['sabah', 'film', 'uyku', 'cikis']
const tarih = () =>
  new Date().toLocaleDateString(dil === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })
export const ALARM = [
  ['evde', ['Evdeyim', 'Home']],
  ['gece', ['Gece', 'Night']],
  ['disari', ['Dışarıda', 'Away']]
]

// Sahne düğmesi: adı, etkilediği cihaz sayısı, açıksa ne zamandan beri açık olduğu
export const sahneDugme = k =>
  `<button type="button" class="sahne-d" data-mod="${k}">${ikon(MODLAR[k].ikon, 26)}<b>${T(MODLAR[k].ad)}</b><small data-sahne="${k}"></small></button>`
export function sahneYaz(kok) {
  kok.querySelectorAll('[data-sahne]').forEach(e => {
    const k = e.dataset.sahne,
      acik = genel.mod === k && genel.modZ
    e.textContent = acik
      ? T([`${saatKisa(genel.modZ)} açıldı`, `since ${saatKisa(genel.modZ)}`])
      : T([`${modSayisi(k)} cihaz`, adet(modSayisi(k), 'device')])
  })
}

const html = tam => `
  <div class="ev-ust">
    <header class="e-bas">
      <p>${tarih()}</p>
      <div class="e-dugme">
        <button type="button" class="yuvarlak mik" data-asistan aria-label="${T(['Sesli asistanı aç', 'Open the voice assistant'])}">${ikon('mikrofon')}</button>
        <button type="button" class="yuvarlak" data-git="takip/akis" aria-label="${T(['Bildirimler', 'Notifications'])}">${ikon('zil')}<b class="rozet" hidden></b></button>
        <button type="button" class="yuvarlak" data-git="ayar" aria-label="${T(['Ayarlar', 'Settings'])}">${ikon('ayar')}</button>
      </div>
    </header>
    <h2 class="ev-cumle" tabindex="-1"></h2>
    <p class="ev-alt"></p>
    ${bolum('alarm', durum.alarmpanel.mod, ALARM, ['Alarm modu', 'Alarm mode'])}
  </div>
  <div class="ev-plan">
    ${planHtml()}
    <p class="plan-ipucu" ${depo.oku('ozd-plan-gordu', '') ? 'hidden' : ''}>${T(['Odaya dokun, ışığını ve perdesini ayarla.', 'Tap a room to set its light and curtain.'])}</p>
  </div>
  <div class="ev-yan">
    <div class="ikikart">
      <button type="button" class="kutu" data-git="takip/akis"><small>${T(['Çalışıyor', 'Running'])}</small><b data-calisan></b><span data-calisan-alt></span></button>
      <button type="button" class="kutu" data-git="takip/enerji"><small>${T(['Şu an', 'Right now'])}</small><b data-guc></b><span data-bugun></span></button>
    </div>
    <div class="baslik-satir"><h3>${T(['Sahneler', 'Scenes'])}</h3><button type="button" data-git="otomasyon">${T(['Tümü', 'All'])}${ikon('sag', 18)}</button></div>
    <div class="sahne-4">${SAHNE.map(sahneDugme).join('')}</div>
    ${tam ? `<div class="ev-son"><div class="baslik-satir"><h3>${T(['Son olanlar', 'Latest'])}</h3><button type="button" data-git="takip/akis">${T(['Tümü', 'All'])}${ikon('sag', 18)}</button></div><ul class="akis-liste" data-son></ul></div>` : ''}
  </div>`

// Ev sekmesi: durum cümlesi, plan ve sahneler
export function evEkrani(e, oda, { git, geri, kok, tam, sonYaz }) {
  e.innerHTML = html(tam)
  const plan = e.querySelector('.plan'),
    $ = s => e.querySelector(s)
  const odalar = Object.keys(ODALAR)
  const sayfa = altSayfa(kok, {
    kapat: geri,
    komsu: yon => {
      const i = odalar.indexOf(sayfa.oda)
      git('ev/' + odalar[(i + yon + odalar.length) % odalar.length], { yerine: true })
    }
  })

  // Oda açılınca plan o odaya yaklaşır ve ekranın üstüne kayar
  function odaAc(o) {
    e.classList.toggle('oda-acik', !!o)
    planYaklas(e, o)
    if (o) {
      depo.yaz('ozd-plan-gordu', '1')
      $('.plan-ipucu').hidden = true
      sayfa.ac(o)
      e.scrollTo({ top: $('.ev-plan').offsetTop - 8, behavior: 'smooth' })
    } else {
      sayfa.kapa()
      e.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
  plan.addEventListener('click', x => {
    if (plan.classList.contains('yakin')) return geri()
    const o = x.target.closest('[data-oda]')?.dataset.oda
    if (o) git('ev/' + o)
  })

  let sonMod = genel.modZ
  // Değerleri yeniler, ekranı baştan kurmaz
  function guncelle() {
    const c = evCumlesi(),
      l = calisanlar(),
      b = bugun(),
      r = $('.rozet'),
      n = gorulmeyen()
    $('.ev-cumle').textContent = T(c.baslik) + '.'
    $('.ev-cumle').classList.toggle('uyari', c.uyari)
    $('.ev-alt').textContent = T(c.alt) + '.'
    r.hidden = !n
    r.textContent = n
    // Sahne uygulandıysa ışık evin içinde soldan sağa süzülür
    if (genel.modZ !== sonMod) {
      sonMod = genel.modZ
      plan.classList.add('supur')
      setTimeout(() => plan.classList.remove('supur'), 1900)
    }
    planGuncelle(e)
    sahneYaz(e)
    sayfa.guncelle()
    $('[data-calisan]').textContent = l.length ? T(CIHAZ[l[0].id].ad) : T(['Yok', 'Nothing'])
    $('[data-calisan-alt]').textContent = l.length
      ? (l[0].kalan ? T(sureYaz(l[0].kalan)) : T(l[0].ne)) +
        (l.length > 1 ? T([`, ${l.length - 1} cihaz daha`, `, ${l.length - 1} more`]) : '')
      : T(['Bütün cihazlar beklemede', 'All devices are idle'])
    $('[data-guc]').textContent = sayi(toplamGuc()) + ' W'
    $('[data-bugun]').textContent = T([`bugün ${sayi(b.kwh, 1)} kWh`, `${sayi(b.kwh, 1)} kWh today`])
    e.querySelectorAll('[data-alarm]').forEach(d =>
      d.setAttribute('aria-pressed', d.dataset.alarm === durum.alarmpanel.mod)
    )
    const s = $('[data-son]')
    if (s) sonYaz(s, 4)
  }
  guncelle()
  if (oda) requestAnimationFrame(() => odaAc(oda))
  return { param: odaAc, guncelle, sn: guncelle, temizle: () => sayfa.e.remove() }
}
