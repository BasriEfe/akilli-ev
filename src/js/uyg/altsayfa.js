// Oda sayfası: planda bir odaya dokununca alttan (geniş ekranda sağdan) gelir. En çok kullanılan ayarlar en üsttedir.
import { CIHAZLAR, ODALAR } from '../core/devices.js'
import { durum, ayarla, guce } from '../core/store.js'
import { T, sayi } from '../core/i18n.js'
import { iklim, isikMi } from '../core/takip.js'
import { ikon } from '../ui/ikon.js'
import { guncelle as baglariYaz } from '../ui/bagla.js'
import { satir } from './parca.js'

// Büyük kaydırıcı: parmağın dolu çubuğu sürüklediği, tek bakışta okunan ayar
const surgu = (k, i, ad) => {
  const yazi = `${ikon(i, 24)}<span>${T(ad)}</span>`
  return `<div class="surgu" data-surgu="${k}"><label for="s-${k}">${yazi}</label><output></output><div class="surgu-dolu" aria-hidden="true"><b>${yazi}</b><i></i></div><input id="s-${k}" type="range" min="0" max="100" step="1"></div>`
}

// Alttan açılan oda ve cihaz sayfası
export function altSayfa(kok, { kapat, komsu }) {
  const e = document.createElement('section')
  e.className = 'alt-sayfa'
  e.setAttribute('role', 'dialog')
  e.setAttribute('aria-labelledby', 'as-baslik')
  e.hidden = true
  kok.append(e)
  let oda = null
  const var_ = () => ({
    isik: durum['isik-' + oda],
    perde: durum['perde-' + oda] || (oda === 'balkon' ? durum.tente : null),
    klima: durum['klima-' + oda]
  })
  const perdeId = () => (oda === 'balkon' ? 'tente' : 'perde-' + oda)

  // Sayfanın içeriğini yazar
  function ciz() {
    const v = var_(),
      l = CIHAZLAR.filter(c => c.oda === oda && c.id !== 'isik-' + oda && c.id !== perdeId())
    e.innerHTML = `<div class="as-tut" aria-hidden="true"></div>
      <header><div><h2 id="as-baslik" tabindex="-1">${T(ODALAR[oda].kisa || ODALAR[oda].ad)}</h2><p data-olcum></p></div><button type="button" class="yuvarlak" data-komsu="-1" aria-label="${T(['Önceki oda', 'Previous room'])}">${ikon('sol', 20)}</button><button type="button" class="yuvarlak" data-komsu="1" aria-label="${T(['Sonraki oda', 'Next room'])}">${ikon('sag', 20)}</button><button type="button" class="yuvarlak" data-alt-kapat aria-label="${T(['Odayı kapat', 'Close the room'])}">${ikon('kapat')}</button></header>
      <div class="as-govde" data-lenis-prevent>
        ${v.isik ? surgu('isik', 'isik', ['Işık', 'Light']) : ''}${v.perde ? surgu('perde', oda === 'balkon' ? 'gunes' : 'balkon', oda === 'balkon' ? ['Tente', 'Awning'] : ['Perde', 'Curtain']) : ''}
        ${v.klima || oda === 'salon' ? `<div class="derece">${ikon('iklim', 24)}<span>${T(['Hedef sıcaklık', 'Target'])}<small data-tutan></small></span><button type="button" class="yuvarlak" data-isi="-1" aria-label="${T(['Bir derece düşür', 'One degree cooler'])}">${ikon('eksi')}</button><output></output><button type="button" class="yuvarlak" data-isi="1" aria-label="${T(['Bir derece artır', 'One degree warmer'])}">${ikon('arti')}</button></div>` : ''}
        <ul class="liste">${l.map(satir).join('')}</ul>
        <div class="as-alt"><button type="button" class="cip" data-kapat="${oda}">${ikon('guc', 20)}${T(['Hepsini kapat', 'Turn all off'])}</button><a class="cip" href="./index.html#oda=${oda}">${ikon('kus', 20)}${T(['3D gez', 'Walk in 3D'])}</a></div>
      </div>`
    baglariYaz(e)
    guncelle()
  }
  // Işık sürgüsü odanın bütün lambalarını birlikte ayarlar
  const isikYaz = b =>
    CIHAZLAR.filter(c => c.oda === oda && isikMi(c)).forEach(
      c =>
        (c.id === 'isik-' + oda || durum[c.id].on || !b) &&
        ayarla(c.id, b ? { on: true, bri: Math.max(5, b) } : { on: false })
    )
  // Hedefi klima açıksa klima, değilse evin termostatı belirler
  const dereceId = () => (var_().klima?.on ? 'klima-' + oda : 'termostat')
  function tutan() {
    const k = var_().klima,
      isitiyor = k?.mod === 'isit'
    if (k?.on) return T(isitiyor ? ['Klima ısıtıyor', 'AC is heating'] : ['Klima soğutuyor', 'AC is cooling'])
    return durum.termostat.on
      ? T(['Evin termostatı', 'House thermostat'])
      : T(['Termostat kapalı', 'Thermostat is off'])
  }
  // Artı ve eksi odanın klimasını yeni hedefe göre ısıtmaya ya da soğutmaya alır
  function hedefKaydir(n) {
    const y = Math.max(16, Math.min(28, durum[dereceId()].isi + n)),
      k = 'klima-' + oda
    if (!durum[k]) return ayarla('termostat', { on: true, isi: y })
    const mod = y >= durum.termostat.isi ? 'isit' : 'sogut'
    durum[k].on || guce(k, true)
    ayarla(k, { isi: y, mod })
  }
  // Açıkken değişen değerleri yeniler
  function guncelle() {
    if (!oda) return
    const v = var_(),
      i = iklim(oda),
      yaz = (k, d, m) => {
        const s = e.querySelector(`[data-surgu=${k}]`)
        if (!s) return
        const g = s.querySelector('input')
        if (document.activeElement !== g || +g.value !== d) g.value = d
        s.style.setProperty('--d', d + '%')
        s.querySelectorAll('output, i').forEach(y => (y.textContent = m))
      }
    e.querySelector('[data-olcum]').textContent = T([
      `Şu an ${i.isi} °C, nem %${i.nem}`,
      `${i.isi} °C now, ${i.nem}% humidity`
    ])
    if (v.isik) {
      const d = v.isik.on ? v.isik.bri : 0
      yaz('isik', d, d ? T([`%${d}`, `${d}%`]) : T(['Kapalı', 'Off']))
    }
    if (v.perde)
      yaz(
        'perde',
        v.perde.acik,
        v.perde.acik ? T([`%${v.perde.acik} açık`, `${v.perde.acik}% open`]) : T(['Kapalı', 'Closed'])
      )
    const o = e.querySelector('.derece output')
    if (o) {
      const s = durum[dereceId()]
      o.textContent = `${sayi(s.isi, s.isi % 1 ? 1 : 0)}°`
      e.querySelector('[data-tutan]').textContent = tutan()
    }
  }
  // Sayfayı açar
  function ac(o) {
    const ilk = !oda
    oda = o
    ciz()
    e.hidden = false
    if (ilk) {
      e.offsetWidth
      e.classList.add('acik')
    } else
      e.querySelector('.as-govde').animate?.(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
      )
    e.querySelector('h2').focus({ preventScroll: true })
  }
  function kapa() {
    if (!oda) return
    oda = null
    e.classList.remove('acik')
    setTimeout(() => {
      if (!oda) e.hidden = true
    }, 420)
  }

  e.addEventListener('input', x => {
    const k = x.target.closest('[data-surgu]')?.dataset.surgu,
      d = +x.target.value
    if (k === 'isik') isikYaz(d)
    if (k === 'perde') ayarla(perdeId(), { acik: d })
  })
  e.addEventListener('click', x => {
    if (x.target.closest('[data-alt-kapat]')) return kapat()
    const k = +x.target.closest('[data-komsu]')?.dataset.komsu
    if (k) return komsu(k)
    const n = +x.target.closest('[data-isi]')?.dataset.isi
    if (n) hedefKaydir(n)
  })
  e.addEventListener('keydown', x => {
    if (x.key === 'Escape') kapat()
    if (x.target.tagName !== 'INPUT') {
      if (x.key === 'ArrowLeft') komsu(-1)
      if (x.key === 'ArrowRight') komsu(1)
    }
  })
  // Aşağı çekince kapanır
  let y0 = null,
    d = 0
  e.addEventListener('pointerdown', x => {
    if (
      x.target.closest('header button, .as-govde') ||
      (matchMedia('(min-width: 900px)').matches && e.closest('.app-sayfa'))
    )
      return
    y0 = x.clientY
    d = 0
    e.setPointerCapture(x.pointerId)
    e.style.transition = 'none'
  })
  e.addEventListener('pointermove', x => {
    if (y0 === null) return
    d = Math.max(0, x.clientY - y0)
    e.style.transform = `translateY(${d}px)`
  })
  const birak = () => {
    if (y0 === null) return
    y0 = null
    e.style.transition = e.style.transform = ''
    if (d > 90) kapat()
  }
  e.addEventListener('pointerup', birak)
  e.addEventListener('pointercancel', birak)
  return {
    ac,
    kapa,
    guncelle,
    e,
    get oda() {
      return oda
    }
  }
}
