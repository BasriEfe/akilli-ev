// Takip: evde olan her şey tek yerde. Dört bölüm: Akış, Güvenlik, Enerji, Bakım.
import { CIHAZ, CIHAZLAR, ODALAR } from '../core/devices.js'
import { durum, odaGucu, toplamGuc, guce, ayarla, olay } from '../core/store.js'
import { T, dil, sayi, adet } from '../core/i18n.js'
import { gun } from '../core/enerji.js'
import {
  calisanlar,
  sureYaz,
  acikSure,
  acikIsik,
  iklim,
  bugun,
  enCok,
  piller,
  filtreler,
  yenile,
  bakimSayisi,
  gunesSaati,
  saatYaz
} from '../core/takip.js'
import { gunluk, goruldu, kaydet } from '../core/gunluk.js'
import { kameraCiz } from '../core/kamera.js'
import { akisKur } from '../ui/akis.js'
import { yigin, cubuk } from '../ui/grafik.js'
import { panelKur } from '../ui/panel.js'
import { guncelle as baglariYaz } from '../ui/bagla.js'
import { ikon } from '../ui/ikon.js'
import { ALARM } from './ekran-ev.js'
import { bolum, satir, gorsel, odaAdi, saatKisa } from './parca.js'

export const BOLUM = [
  ['akis', ['Akış', 'Activity']],
  ['guvenlik', ['Güvenlik', 'Security']],
  ['enerji', ['Enerji', 'Energy']],
  ['bakim', ['Bakım', 'Care']]
]
const SUZ = [
  ['hepsi', ['Tüm kayıtlar', 'All records']],
  ['guvenlik', ['Yalnızca güvenlik', 'Security only']],
  ['enerji', ['Yalnızca enerji', 'Energy only']],
  ['otomasyon', ['Yalnızca otomasyon', 'Automation only']],
  ['cihaz', ['Yalnızca cihazlar', 'Devices only']]
]
let suz = 'hepsi'

// --- Zaman akışı satırı: saat, ikon, cümle ve varsa düğmesi ---
const olaySatir =
  k => `<li class="t-${k.tur}${k.onemli ? ' onemli' : ''}"><time>${saatKisa(k.z)}</time><span class="t-ik">${ikon(k.i, 18)}</span>
  ${k.id && CIHAZ[k.id] ? `<button type="button" class="t-ad" data-git="cihaz/${k.id}">${T(k.m)}</button>` : `<span class="t-ad">${T(k.m)}</span>`}
  ${k.ey && Date.now() - k.z < 36e5 ? `<button type="button" class="cip" ${k.ey.git ? `data-git="${k.ey.git}"` : `data-uygula="${k.z}"`}>${T(k.ey.ad)}</button>` : ''}</li>`
// Gün başlığı. Uygulama gece yarısını açık geçirirse dünden eskiler tarihle yazılır
const gunBasi = z => new Date(z).setHours(0, 0, 0, 0)
const gunAdi = z => {
  const fark = Math.round((gunBasi(Date.now()) - gunBasi(z)) / 864e5)
  if (fark < 2) return fark ? ['Dün', 'Yesterday'] : ['Bugün', 'Today']
  return ['tr-TR', 'en-GB'].map(d => new Date(z).toLocaleDateString(d, { day: 'numeric', month: 'long' }))
}
// Listeyi yalnızca kayıtlar ya da gün değiştiyse yeniden yazar; yeni gelen satır üstten süzülerek girer
export function akisYaz(ul, n = 60, l = gunluk()) {
  l = l.slice(0, n)
  const a = l.map(k => k.z + (k.ey ? '+' : '')).join() + dil + gunBasi(Date.now())
  if (ul.dataset.a === a) return
  const yeni = ul.dataset.a && l[0]?.g && Date.now() - l[0].z < 3000
  ul.dataset.a = a
  let son = ''
  ul.innerHTML = l
    .map(k => {
      const g = gunBasi(k.z),
        bas = n > 10 && g !== son ? `<li class="t-gun"><h3>${T(gunAdi(k.z))}</h3></li>` : ''
      son = g
      return bas + olaySatir(k)
    })
    .join('')
  if (yeni) ul.querySelector('li:not(.t-gun)')?.classList.add('yeni')
}

// --- Bölümler: her biri { html, kur } ---
const KISIM = {
  akis: {
    html: () => `
      <ul class="simdi-izgara">
        ${[
          ['kilit', 'takip/guvenlik', ['Giriş kapısı', 'Front door']],
          ['guvenlik', 'takip/guvenlik', ['Alarm', 'Alarm']],
          ['enerji', 'takip/enerji', ['Çekilen güç', 'Power']],
          ['iklim', 'cihaz/termostat', ['İçerisi', 'Inside']],
          ['isik', 'cihazlar/acik', ['Işıklar', 'Lights']],
          ['sensor', 'takip/bakim', ['Duman ve su', 'Smoke and water']]
        ]
          .map(
            ([i, y, a]) =>
              `<li><button type="button" class="kutu" data-git="${y}">${ikon(i, 22)}<b data-s="${i}"></b><small>${T(a)}</small></button></li>`
          )
          .join('')}
      </ul>
      <section class="calisan-bolum"><h3>${T(['Şu an çalışanlar', 'Running now'])}</h3><ul class="calisanlar"></ul></section>
      <section class="gun-bolum">
        <div class="baslik-satir"><h3 id="kayit-baslik">${T(['Kayıtlar', 'Records'])}</h3><select data-suz aria-label="${T(['Kayıtları süz', 'Filter records'])}">${SUZ.map(([k, a]) => `<option value="${k}">${T(a)}</option>`).join('')}</select></div>
        <ul class="akis-liste uzun"></ul>
      </section>`,
    kur(e) {
      goruldu()
      const cl = e.querySelector('.calisanlar'),
        al = e.querySelector('.akis-liste')
      let son = ''
      function guncelle() {
        const n = acikIsik().length,
          yaz = (k, v, u) => {
            const b = e.querySelector(`[data-s=${k}]`)
            if (b.textContent !== v) b.textContent = v
            b.closest('.kutu').classList.toggle('uyari', !!u)
          }
        yaz('kilit', durum.kilit.kilitli ? T(['Kilitli', 'Locked']) : T(['Açık', 'Open']), !durum.kilit.kilitli)
        yaz('guvenlik', T(ALARM.find(a => a[0] === durum.alarmpanel.mod)[1]))
        yaz('enerji', sayi(toplamGuc()) + ' W')
        yaz('iklim', iklim('salon').isi + '°')
        yaz('isik', n ? T([`${n} açık`, `${n} on`]) : T(['Kapalı', 'Off']))
        const test = ['duman', 'sizinti-mutfak', 'sizinti-banyo1', 'sizinti-banyo2'].some(
          id => Date.now() - (durum[id]._test || 0) < 6000
        )
        yaz('sensor', test ? T(['Test', 'Test']) : T(['Sorun yok', 'All clear']))
        // Çalışanlar: yeniden çizim yalnızca liste değişince, süre çubuğu her saniye ilerler
        const l = calisanlar(),
          a = l.map(x => x.id + x.ne[0]).join() + dil
        if (a !== son) {
          son = a
          cl.innerHTML =
            l
              .map(
                x =>
                  `<li data-is="${x.id}">${gorsel(x.id)}<button type="button" data-git="cihaz/${x.id}"><b>${T(CIHAZ[x.id].ad)}</b><small></small></button><button type="button" class="yuvarlak" data-durdur="${x.id}" aria-label="${T([`${T(CIHAZ[x.id].ad)}: kapat`, `Turn off ${T(CIHAZ[x.id].ad)}`])}">${ikon('guc', 20)}</button><i><u></u></i></li>`
              )
              .join('') || `<li class="bos">${T(['Şu an çalışan cihaz yok.', 'Nothing is running right now.'])}</li>`
        }
        l.forEach(x => {
          const li = cl.querySelector(`[data-is="${x.id}"]`),
            s = acikSure(x.id)
          li.querySelector('small').textContent =
            T(x.ne) + (x.kalan ? ', ' + T(sureYaz(x.kalan)) : s ? ', ' + T(s) : '')
          li.classList.toggle('sureli', !!x.oran)
          if (x.oran) li.querySelector('u').style.transform = `scaleX(${x.oran.toFixed(3)})`
        })
        akisYaz(
          al,
          60,
          gunluk().filter(k => suz === 'hepsi' || k.tur === suz || (suz === 'otomasyon' && k.tur === 'sahne'))
        )
        if (!al.children.length)
          al.innerHTML = `<li class="bos">${T(['Bu türde kayıt yok.', 'No records of this kind.'])}</li>`
      }
      e.addEventListener('click', x => {
        const d = x.target.closest('[data-durdur]')?.dataset.durdur
        if (d) ayarla(d, { on: false, _yika: 0, _brew: 0, _su: 0 })
      })
      const sec = e.querySelector('[data-suz]')
      sec.value = suz
      sec.addEventListener('change', () => {
        suz = sec.value
        guncelle()
      })
      guncelle()
      return { guncelle, sn: guncelle }
    }
  },
  guvenlik: {
    html: () => `
      ${bolum('alarm', durum.alarmpanel.mod, ALARM, ['Alarm modu', 'Alarm mode'])}
      <div class="kam-izgara">${[
        ['kapi', ['Kapı önü', 'Front door'], 'zil'],
        ['koridor', ['Koridor', 'Hallway'], 'kamera'],
        ['cocuk', ['Çocuk odası', "Kids' room"], 'kamera-cocuk']
      ]
        .map(
          ([k, a, id]) =>
            `<figure class="kam"><button type="button" data-tamekran aria-label="${T([`${a[0]} kamerasını tam ekran aç`, `Open the ${a[1].toLowerCase()} camera full screen`])}"><canvas data-kam="${k}" width="640" height="${k === 'kapi' ? 400 : 480}"></canvas></button><figcaption>${T(a)}<small data-hareket="${id}"></small></figcaption></figure>`
        )
        .join('')}</div>
      <section class="kutu kilit-kutu"><h3>${T(['Giriş kapısı', 'Front door'])}</h3><div data-kilit></div></section>
      <section><h3>${T(['Sensörler', 'Sensors'])}</h3><ul class="liste">${CIHAZLAR.filter(c => c.tur === 'sensor')
        .map(satir)
        .join('')}</ul></section>`,
    kur(e) {
      const panel = panelKur(e.querySelector('[data-kilit]'), 'kilit', { baslik: false, guc: false })
      let acik = true
      // Kameralar saniyede yaklaşık 11 kare çizer, sekme arkadayken durur
      const k = [...e.querySelectorAll('[data-kam]')].map(t => [t, t.getContext('2d')])
      const kare = t => {
        if (!acik) return
        if (!document.hidden)
          for (const [c, x] of k)
            kameraCiz(
              x,
              c.width,
              c.height,
              c.dataset.kam,
              t / 1000,
              c.dataset.kam === 'kapi' && Date.now() - (durum.zil._cal || 0) < 2e4
            )
        setTimeout(() => requestAnimationFrame(kare), 90)
      }
      requestAnimationFrame(kare)
      e.addEventListener('click', x => {
        const f = x.target.closest('[data-tamekran]')?.closest('.kam')
        if (!f) return
        if (document.fullscreenElement) document.exitFullscreen()
        else if (f.requestFullscreen) f.requestFullscreen().catch(() => f.classList.toggle('buyuk'))
        else f.classList.toggle('buyuk')
      })
      const son = { zil: ['zil'], kamera: ['hareket'], 'kamera-cocuk': ['sensor-cocuk'] }
      const guncelle = () => {
        e.querySelectorAll('[data-alarm]').forEach(d =>
          d.setAttribute('aria-pressed', d.dataset.alarm === durum.alarmpanel.mod)
        )
        for (const id in son) {
          const g = gunluk().find(q => son[id].includes(q.id))
          e.querySelector(`[data-hareket="${id}"]`).textContent = g
            ? T([`son hareket ${saatKisa(g.z)}`, `last motion ${saatKisa(g.z)}`])
            : T(['hareket yok', 'no motion'])
        }
      }
      guncelle()
      return {
        guncelle,
        temizle: () => {
          acik = false
          panel()
        }
      }
    }
  },
  enerji: {
    html: () => `
      <div data-akis></div>
      <div class="uckart">
        <div class="kutu"><b data-deger="kwh"></b><small>${T(['bugün harcanan', 'used today'])}</small></div>
        <div class="kutu"><b data-deger="uretim"></b><small>${T(['güneşten gelen', 'from the sun'])}</small></div>
        <div class="kutu"><b data-deger="tl"></b><small>${T(['şebekeye ödenen', 'paid to the grid'])}</small></div>
      </div>
      <section><h3>${T(['Bugün en çok harcayanlar', 'Top consumers today'])}</h3><ol class="encok"></ol></section>
      <section class="e-kart" data-gun></section>
      <section><h3>${T(['Şu an odalara göre', 'By room right now'])}</h3><div class="e-kart"><ul class="cubuklar" data-odalar></ul></div></section>
      <p class="gunes-not"></p>`,
    kur(e) {
      const akis = akisKur(e.querySelector('[data-akis]'))
      yigin(e.querySelector('[data-gun]'), {
        birim: 'kW',
        ondalik: 2,
        baslik: ['Bugünkü elektriğin kaynağı', "Source of today's electricity"],
        her: 6,
        veri: () => {
          const g = gun()
          return {
            et: Array.from({ length: 24 }, (_, i) => `${i}:00`),
            seri: [
              ['gunes', ['Güneş', 'Solar'], '--g1'],
              ['pil', ['Pil', 'Battery'], '--g3'],
              ['sebeke', ['Şebeke', 'Grid'], '--g2']
            ].map(([k, ad, renk]) => ({ ad, renk, v: g[k] }))
          }
        }
      })
      const odalar = cubuk(e.querySelector('[data-odalar]'), {
        birim: 'W',
        veri: () => Object.entries(ODALAR).map(([o, v]) => ({ ad: v.ad, v: odaGucu(o), yol: '#/ev/' + o }))
      })
      const s = gunesSaati()
      e.querySelector('.gunes-not').textContent = T([
        `Antalya'da bugün gün doğumu ${saatYaz(s.dogus)}, gün batımı ${saatYaz(s.batis)}.`,
        `Sunrise in Antalya today ${saatYaz(s.dogus)}, sunset ${saatYaz(s.batis)}.`
      ])
      const guncelle = () => {
        const b = bugun(),
          l = enCok(3)
        akis()
        odalar()
        e.querySelector('[data-deger=kwh]').textContent = sayi(b.kwh, 1) + ' kWh'
        e.querySelector('[data-deger=uretim]').textContent = sayi(b.uretim, 1) + ' kWh'
        e.querySelector('[data-deger=tl]').textContent = sayi(b.tl, 0) + ' ₺'
        e.querySelector('.encok').innerHTML = l
          .map(
            x =>
              `<li>${gorsel(x.id)}<button type="button" data-git="cihaz/${x.id}"><b>${T(CIHAZ[x.id].ad)}</b><i><u style="width:${((x.kwh / (l[0].kwh || 1)) * 100).toFixed(1)}%"></u></i></button><span>${sayi(x.kwh, 2)} kWh</span></li>`
          )
          .join('')
      }
      guncelle()
      return { guncelle, sn: () => akis() }
    }
  },
  bakim: {
    html: () => `<p class="bakim-ozet"></p>
      <section><h3>${T(['Sensör pilleri', 'Sensor batteries'])}</h3><ul class="bakimlar" data-pil></ul></section>
      <section><h3>${T(['Filtre ve temizlik', 'Filters and cleaning'])}</h3><ul class="bakimlar" data-filtre></ul></section>
      <button type="button" class="satir" data-test><span>${ikon('sensor')}${T(['Duman ve su sensörlerini dene', 'Test the smoke and leak sensors'])}</span>${ikon('sag', 20)}</button>`,
    kur(e) {
      const satirYaz = (id, ad, alt, y, az) =>
        `<li class="${az ? 'az' : ''}">${gorsel(id)}<div><b>${ad}</b><small>${alt}</small><i style="--d:${y}%"></i></div>${az ? `<button type="button" class="cip" data-yenile="${id}">${T(['Değiştirdim', 'Replaced'])}</button>` : `<span>${T([`%${y}`, `${y}%`])}</span>`}</li>`
      const guncelle = () => {
        const n = bakimSayisi()
        e.querySelector('.bakim-ozet').textContent = n
          ? T([`${n} parçanın değişme zamanı geldi.`, `${n} parts need replacing.`])
          : T(['Bütün piller ve filtreler iyi durumda.', 'All batteries and filters are fine.'])
        e.querySelector('[data-pil]').innerHTML = piller()
          .map(p => satirYaz(p.id, T(CIHAZ[p.id].ad), odaAdi(p.id), p.yuzde, p.yuzde < 20))
          .join('')
        e.querySelector('[data-filtre]').innerHTML = filtreler()
          .map(f =>
            satirYaz(
              f.id,
              T(f.ad),
              T([`${T(CIHAZ[f.id].ad)}, ${f.kalan} gün kaldı`, `${T(CIHAZ[f.id].ad)}, ${adet(f.kalan, 'day')} left`]),
              Math.round((f.kalan / f.omur) * 100),
              f.kalan < 10
            )
          )
          .join('')
      }
      e.addEventListener('click', x => {
        const id = x.target.closest('[data-yenile]')?.dataset.yenile
        if (id) {
          yenile(id)
          kaydet('cihaz', 'tik', [`${CIHAZ[id].ad[0]}: parça yenilendi`, `${CIHAZ[id].ad[1]}: part replaced`], { id })
        }
        if (x.target.closest('[data-test]')) {
          for (const s of ['duman', 'sizinti-mutfak', 'sizinti-banyo1', 'sizinti-banyo2'])
            ayarla(s, { _test: Date.now() }, true, true)
          kaydet('guvenlik', 'sensor', ['Duman ve su sensörleri test edildi', 'Smoke and leak sensors tested'], {
            id: 'duman'
          })
          olay(['4 sensör yanıt verdi, sorun yok.', '4 sensors answered, all clear.'])
        }
      })
      guncelle()
      return { guncelle }
    }
  }
}

// Takip sekmesi: Akış, Güvenlik, Enerji ve Bakım bölümleri
export function takipEkrani(e, p = 'akis') {
  e.innerHTML = `<header class="e-bas"><h2 tabindex="-1">${T(['Takip', 'Monitor'])}</h2><p data-canli></p></header>
    <div class="parcali dortlu" role="tablist" aria-label="${T(['Takip bölümleri', 'Monitor sections'])}">${BOLUM.map(([k, a]) => `<button type="button" role="tab" id="t-${k}" aria-controls="t-govde" data-git="takip/${k}">${T(a)}</button>`).join('')}</div>
    <div class="t-govde" id="t-govde" role="tabpanel"></div>`
  let kisim
  // Seçilen bölümü açar
  function param(q = 'akis') {
    kisim?.temizle?.()
    const eski = e.querySelector('.t-govde'),
      g = eski.cloneNode(false)
    eski.replaceWith(g) // dinleyiciler eskisiyle gider
    g.dataset.bolum = q
    g.setAttribute('aria-labelledby', 't-' + q)
    g.innerHTML = KISIM[q].html()
    baglariYaz(g)
    e.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.id === 't-' + q))
    e.scrollTop = 0
    kisim = KISIM[q].kur(g)
  }
  const say = () => {
    const n = gunluk().filter(k => gunBasi(k.z) === gunBasi(Date.now())).length,
      y = T([`bugün ${n} kayıt`, `${adet(n, 'entry', 'entries')} today`]),
      yer = e.querySelector('[data-canli]')
    if (yer.textContent !== y) yer.textContent = y
  }
  const guncelle = () => {
    kisim.guncelle?.()
    say()
  }
  param(p in KISIM ? p : 'akis')
  guncelle()
  const sn = () => {
    kisim.sn?.()
    say()
  }
  return { param, guncelle, sn, temizle: () => kisim.temizle?.() }
}
// Bildirimdeki düğme (ör. "Kilitle") kayıttaki işi yapar
export const kayitUygula = z => {
  const k = gunluk().find(x => x.z === +z)
  if (k?.ey?.id) ayarla(k.ey.id, k.ey.yama)
}
export { guce }
