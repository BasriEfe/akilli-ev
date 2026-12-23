// Kontrol paneli: cihazın şemasından düğme, kaydırıcı ve özel bileşenleri üretir.
// 3D cihaz ekranı ile mobil uygulama aynı paneli kullanır.
import '../../css/panel.css'
import { T, sayi, dilDegisince } from '../core/i18n.js'
import { CIHAZ, CIHAZLAR, ODALAR, KIYAFET, KITAPLAR, URUNLER } from '../core/devices.js'
import { durum, genel, ayarla, genelAyarla, dinle, eylem, guce, guc, olay, yikamayiBaslat } from '../core/store.js'
import { kameraCiz } from '../core/kamera.js'
import { komut, ONERI } from './asistan.js'
import { ikon } from './ikon.js'
import { cal } from './ses.js'
const el = h => {
  const t = document.createElement('template')
  t.innerHTML = h.trim()
  return t.content.firstElementChild
}
const SURE = { _brew: 9, _yika: 16, _yaz: 5, _su: 6, _vak: 1, _cal: 4, _test: 6 }
const RENK = [
  ['#ffb46b', ['Mum', 'Candle']],
  ['#ffd9a8', ['Sıcak beyaz', 'Warm white']],
  ['#fff1dc', ['Gün ışığı', 'Daylight']],
  ['#cfe2ff', ['Serin', 'Cool']],
  ['#ff8a4c', ['Gün batımı', 'Sunset']],
  ['#ff6f61', ['Mercan', 'Coral']],
  ['#7fd0c4', ['Deniz', 'Sea']],
  ['#7aa7ff', ['Gece mavisi', 'Night blue']]
]
// Her kontrol tipi: (c, id, ata) => { e, g(durum) }
const TIP = {
  tog: (c, id) => {
    const e = el(`<button type="button" class="k-tog" role="switch"><span>${T(c.ad)}</span><i></i></button>`)
    e.onclick = () => {
      const v = !durum[id][c.k]
      c.k === 'on' ? guce(id, v) : ayarla(id, { [c.k]: v })
      cal(v ? 'ac' : 'kapa')
    }
    return { e, g: s => e.setAttribute('aria-checked', !!s[c.k]) }
  },
  sld: (c, id) => {
    const n = 'k-' + id + c.k,
      e = el(
        `<div class="k-sld"><label for="${n}">${T(c.ad)}</label><output></output><input id="${n}" type="range" min="${c.min}" max="${c.max}" step="${c.adim}"></div>`
      ),
      i = e.querySelector('input'),
      o = e.querySelector('output')
    i.oninput = () => ayarla(id, { [c.k]: +i.value })
    return {
      e,
      g: s => {
        const v = s[c.k]
        i.value = v
        i.style.setProperty('--d', ((v - c.min) / (c.max - c.min)) * 100 + '%')
        o.textContent = c.birim === '%' ? T([`%${v}`, `${v}%`]) : sayi(v, c.adim % 1 ? 1 : 0) + c.birim
      }
    }
  },
  opt: (c, id) => {
    const e = el(
      `<fieldset class="k-opt"><legend>${T(c.ad)}</legend><div>${c.sec.map(([v, ad], i) => `<button type="button" data-i="${i}">${T(ad)}</button>`).join('')}</div></fieldset>`
    )
    e.onclick = x => {
      const b = x.target.closest('[data-i]')
      if (!b) return
      const v = c.sec[b.dataset.i][0]
      ayarla(id, { [c.k]: v, ...(c.k === 'zaman' ? { bitis: v ? Date.now() + v * 6e4 : 0 } : {}) })
    }
    return {
      e,
      g: s => e.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', s[c.k] === c.sec[i][0]))
    }
  },
  act: (c, id) => {
    const e = el(
      `<button type="button" class="k-act${c.birincil ? ' ana' : ''}"><span>${T(c.ad)}</span><i></i></button>`
    )
    let z
    e.onclick = () => {
      eylem(id, c)
      cal(c.k === '_brew' ? 'kahve' : c.k === '_vak' ? 'vak' : c.k === '_cal' ? 'zil' : 'ac')
    }
    return {
      e,
      g: s => {
        const q = SURE[c.k],
          t = q && s[c.k] ? (Date.now() - s[c.k]) / 1000 : 99
        clearTimeout(z)
        if (t < q && c.birincil) {
          e.disabled = true
          const i = e.querySelector('i')
          i.style.transition = 'none'
          i.style.transform = `scaleX(${t / q})`
          i.offsetWidth
          i.style.transition = `transform ${q - t}s linear`
          i.style.transform = 'none'
          z = setTimeout(
            () => {
              e.disabled = false
              i.style.transition = 'none'
              i.style.transform = 'scaleX(0)'
              if (c.k === '_brew') {
                olay(['Kahven hazır, afiyet olsun.', 'Your coffee is ready, enjoy.'])
                cal('zil')
              }
            },
            (q - t) * 1000
          )
        }
      }
    }
  },
  renk: (c, id) => {
    const e = el(
        `<fieldset class="k-renk"><legend>${T(c.ad)}</legend><div>${RENK.map(([r, ad]) => `<button type="button" style="--r:${r}" data-r="${r}" aria-label="${T(ad)}"></button>`).join('')}<label class="k-tekerlek" title="${T(['Başka renk', 'Custom'])}"><span class="gizli">${T(['Başka renk', 'Custom colour'])}</span><input type="color"></label></div></fieldset>`
      ),
      i = e.querySelector('input')
    e.onclick = x => x.target.dataset.r && ayarla(id, { [c.k]: x.target.dataset.r, on: true })
    i.oninput = () => ayarla(id, { [c.k]: i.value, on: true })
    return {
      e,
      g: s => {
        i.value = s[c.k]
        e.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === s[c.k]))
      }
    }
  },
  saat: (c, id) => {
    const n = 'k-' + id + c.k,
      e = el(`<div class="k-saat"><label for="${n}">${T(c.ad)}</label><input id="${n}" type="time"></div>`),
      i = e.querySelector('input')
    i.onchange = () => ayarla(id, { [c.k]: i.value })
    return { e, g: s => (i.value = s[c.k]) }
  },
  bilgi: c => {
    const e = el(`<dl class="k-bilgi"><dt>${T(c.ad)}</dt><dd></dd></dl>`)
    return { e, g: s => (e.lastElementChild.textContent = T(c.f(s))) }
  },
  harita: (c, id) => {
    const e = el(
      `<fieldset class="k-harita"><legend>${T(c.ad)}</legend><svg viewBox="-12.6 -8.6 25.2 17.2" role="group">${Object.entries(
        ODALAR
      )
        .map(
          ([o, { kutu: k, ad }]) =>
            `<g data-o="${o}" role="button" tabindex="0" aria-label="${T(ad)}"><rect x="${k[0] + 0.1}" y="${k[2] + 0.1}" width="${k[1] - k[0] - 0.2}" height="${k[3] - k[2] - 0.2}" rx=".25"/><text x="${(k[0] + k[1]) / 2}" y="${(k[2] + k[3]) / 2 + 0.25}">${T(
              ad
            )
              .split(/ (?:ve|and) /)[0]
              .replace('Ebeveyn ', '')
              .replace('Main ', '')}</text></g>`
        )
        .join(
          ''
        )}<path class="iz" d="M-11 -4.500H-5M-5 -3.500H-11M-11 -2.500H-5M-5 -1.500H-11M-11 -.500H-5" pathLength="1"/></svg></fieldset>`
    )
    const sec = x => {
      const g = x.target.closest('[data-o]')
      if (g) {
        ayarla(id, { [c.k]: g.dataset.o, on: true })
        cal('ac')
      }
    }
    e.onclick = sec
    e.onkeydown = x => ['Enter', ' '].includes(x.key) && (x.preventDefault(), sec(x))
    return {
      e,
      g: s => {
        e.querySelectorAll('g').forEach(g => g.setAttribute('aria-pressed', g.dataset.o === s[c.k]))
        const k = ODALAR[s[c.k]].kutu,
          n = 5,
          a = k[0] + 0.6,
          b = k[1] - 0.6
        let d = ''
        for (let i = 0; i < n; i++) {
          const y = k[2] + 0.5 + (i * (k[3] - k[2] - 1)) / (n - 1)
          d += `${i ? 'L' : 'M'}${i % 2 ? b : a} ${y}L${i % 2 ? a : b} ${y}`
        }
        const p = e.querySelector('.iz')
        if (p.getAttribute('d') !== d) p.setAttribute('d', d)
        p.classList.toggle('git', !!s.on)
      }
    }
  },
  komut: () => {
    const e = el(
        `<div class="k-komut"><p aria-live="polite">${T(['Bir cümle seç ya da yaz.', 'Pick a phrase or type one.'])}</p><div>${ONERI.slice(
          0,
          5
        )
          .map(o => `<button type="button">${T(o)}</button>`)
          .join(
            ''
          )}</div><form><label class="gizli" for="k-komut-g">${T(['Komut', 'Command'])}</label><input id="k-komut-g" autocomplete="off" placeholder="${T(['Salon ışığını aç', 'Turn on the living room light'])}"><button aria-label="${T(['Gönder', 'Send'])}">${ikon('ok', 20)}</button></form></div>`
      ),
      p = e.firstElementChild,
      s = m => {
        ayarla('asistan', { _dinle: Date.now() })
        p.textContent = T(komut(m))
        cal('ac')
      }
    e.querySelector('div').onclick = x => x.target.closest('button') && s(x.target.textContent)
    e.querySelector('form').onsubmit = x => {
      x.preventDefault()
      const i = e.querySelector('input')
      if (i.value) s(i.value)
      i.value = ''
    }
    return { e, g: () => 0 }
  },
  stok: (c, id) => {
    const e = el(
      `<div class="k-liste"><h3>${T(c.ad)}</h3><ul>${URUNLER.map(([u, ad, g]) => `<li><span>${T(ad)}<small class="${g < 3 ? 'az' : ''}">${g > 60 ? T(['uzun ömürlü', 'long life']) : g === 1 ? T(['yarın bitiyor', 'expires tomorrow']) : T([`${g} gün`, `${g} days`])}</small></span><button type="button" data-u="${u}"></button></li>`).join('')}</ul><p class="k-not"></p></div>`
    )
    e.onclick = x => {
      const u = x.target.dataset.u
      if (!u) return
      const l = durum[id].liste
      ayarla(id, { liste: l.includes(u) ? l.filter(v => v !== u) : [...l, u] })
    }
    return {
      e,
      g: s => {
        e.querySelectorAll('button').forEach(b => {
          const v = s.liste.includes(b.dataset.u)
          b.setAttribute('aria-pressed', v)
          b.textContent = v ? T(['Listede', 'On the list']) : T(['Listeye ekle', 'Add to list'])
        })
        e.querySelector('.k-not').textContent = s.liste.length
          ? T([`Alışveriş listesinde ${s.liste.length} ürün var.`, `${s.liste.length} items on the shopping list.`])
          : T([
              'Domates yarın bitiyor, bu akşam salata yapabilirsin.',
              'The tomatoes expire tomorrow, a salad tonight would use them.'
            ])
      }
    }
  },
  uyku: c => {
    const ev = [2, 1, 0, 0, 1, 2, 1, 0, 1, 2, 3, 1, 0, 1, 2, 2, 1, 2],
      w = 100 / ev.length,
      ad = [
        ['Derin', 'Deep'],
        ['Hafif', 'Light'],
        ['REM', 'REM'],
        ['Uyanık', 'Awake']
      ]
    const e = el(
      `<figure class="k-uyku"><figcaption><b>${T(['7 sa 42 dk', '7 h 42 min'])}</b> ${T(c.ad).toLowerCase()}</figcaption><svg viewBox="0 0 100 44" preserveAspectRatio="none" role="img" aria-label="${T(['Uyku evreleri: 1 saat 35 dakika derin, 4 saat hafif, 2 saat REM', 'Sleep stages: 1 h 35 min deep, 4 h light, 2 h REM'])}">${ev.map((v, i) => `<rect class="u${v}" x="${i * w + 0.25}" y="${(3 - v) * 11 + 1}" width="${w - 0.5}" height="9" rx="1"/>`).join('')}</svg><ul>${ad
        .map((a, i) => `<li class="u${i}">${T(a)}</li>`)
        .reverse()
        .join('')}</ul></figure>`
    )
    return { e, g: () => 0 }
  },
  kod: (c, id) => {
    const e = el(
        `<div class="k-kod"><p>${T(c.ad)}</p><output aria-live="polite"></output><div>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, 'k'].map(n => `<button type="button" data-n="${n}" ${n === 'x' ? `aria-label="${T(['Sil', 'Clear'])}"` : n === 'k' ? `aria-label="${T(['Kilitle', 'Lock'])}"` : ''}>${n === 'x' ? ikon('geri', 20) : n === 'k' ? ikon('kilit', 20) : n}</button>`).join('')}</div></div>`
      ),
      o = e.querySelector('output')
    let g = ''
    const y = m =>
      (o.textContent =
        m ?? (g.replace(/./g, '● ') || (durum[id][c.k] ? T(['Kilitli', 'Locked']) : T(['Açık', 'Open']))))
    e.onclick = x => {
      const n = x.target.closest('[data-n]')?.dataset.n
      if (!n) return
      if (n === 'x') g = g.slice(0, -1)
      else if (n === 'k') {
        g = ''
        ayarla(id, { [c.k]: true })
      } else g += n
      y()
      if (g.length === c.kod.length) {
        const d = g === c.kod
        g = ''
        if (d) {
          ayarla(id, { [c.k]: false })
          cal('ac')
        } else {
          e.classList.add('yanlis')
          cal('kapa')
          setTimeout(() => e.classList.remove('yanlis'), 500)
          y(T(['Kod yanlış', 'Wrong code']))
        }
      }
    }
    return { e, g: () => g || y() }
  },
  kilit: (c, id) => {
    const e = el(
        `<div class="k-kilit"><p aria-live="polite"></p><div class="ray"><button type="button">${ikon('kilit', 24)}</button><span></span></div><button type="button" class="k-act"><span>${T(['Yüzünü okut', 'Scan face'])}</span></button></div>`
      ),
      [p, ray, yz] = e.children,
      t = ray.firstElementChild
    let x0 = null,
      hare = false
    const coz = () => {
        ayarla(id, { [c.k]: false, _ac: Date.now() })
        cal('zil')
        olay(['Kapı açıldı, hoş geldin.', 'The door is open, welcome home.'])
      },
      son = () => ray.clientWidth - t.offsetWidth - 10
    t.onpointerdown = v => {
      x0 = v.clientX
      hare = false
      t.setPointerCapture(v.pointerId)
      t.style.transition = 'none'
    }
    t.onpointermove = v => {
      if (x0 === null) return
      if (Math.abs(v.clientX - x0) > 4) hare = true
      t.style.transform = `translateX(${Math.max(0, Math.min(son(), durum[id][c.k] ? v.clientX - x0 : son() + v.clientX - x0))}px)`
    }
    t.onpointerup = v => {
      if (x0 === null) return
      const d = v.clientX - x0
      x0 = null
      t.style.transition = ''
      if (hare && durum[id][c.k] && d > son() * 0.6) coz()
      else if (hare && !durum[id][c.k] && d < -son() * 0.6) ayarla(id, { [c.k]: true })
      g(durum[id])
    }
    t.onclick = () => {
      if (hare) return
      durum[id][c.k] ? coz() : ayarla(id, { [c.k]: true })
    }
    yz.onclick = () => {
      ayarla(id, { _yuz: Date.now() })
      p.textContent = T(['Yüz taranıyor…', 'Scanning…'])
      setTimeout(coz, 1600)
    }
    const g = s => {
      const k = s[c.k]
      p.textContent = k
        ? T(['Kapı kilitli. Açmak için sağa kaydır.', 'Locked. Slide right to open.'])
        : T(['Kapı açık. Kilitlemek için sola kaydır.', 'Open. Slide left to lock.'])
      t.innerHTML = ikon(k ? 'kilit' : 'kilitacik', 24)
      t.setAttribute('aria-label', k ? T(['Kapıyı aç', 'Unlock the door']) : T(['Kapıyı kilitle', 'Lock the door']))
      e.classList.toggle('acik', !k)
      requestAnimationFrame(() => (t.style.transform = `translateX(${k ? 0 : son()}px)`))
    }
    return { e, g }
  },
  kamera: (c, id) => {
    const e = el(
        `<figure class="k-kamera"><canvas width="640" height="400" role="img" aria-label="${T(c.ad)}"></canvas><figcaption>${T(c.ad)}</figcaption></figure>`
      ),
      x = e.querySelector('canvas').getContext('2d')
    return {
      e,
      g: () => 0,
      kare: z => {
        const s = durum[id]
        x.save()
        if (s.on === false) {
          x.fillStyle = '#0b1320'
          x.fillRect(0, 0, 640, 400)
          x.fillStyle = '#f3ead9'
          x.font = '24px Figtree Variable'
          x.textAlign = 'center'
          x.fillText(T(['Kamera kapalı', 'Camera is off']), 320, 205)
        } else {
          x.translate((s.yon || 0) * -1.5, 0)
          x.scale(1.0, 1)
          kameraCiz(x, 640, 400, id === 'kamera-cocuk' ? 'cocuk' : 'kapi', z, s._cal && Date.now() - s._cal < 6000)
        }
        x.restore()
      }
    }
  },
  kitap: (c, id) => {
    const e = el(
      `<div class="k-kitap"><h3>${T(c.ad)}</h3><ul>${KITAPLAR.map(([ad, yz, r], i) => `<li><button type="button" data-i="${i}" style="--r:${r}"><b>${T(ad)}</b><small>${yz}</small></button></li>`).join('')}</ul><p class="k-not" aria-live="polite"></p></div>`
    )
    const o = [
      ["Marcus Aurelius'un kendine yazdığı notlar.", 'Notes Marcus Aurelius wrote to himself.'],
      [
        'Sağlam, kullanışlı ve güzel yapı üzerine ilk mimarlık kitabı.',
        'The first book on building things that last, work and look good.'
      ],
      ["Troya'dan kaçan Aeneas'ın İtalya'ya uzanan hikâyesi.", 'Aeneas flees Troy and reaches Italy.'],
      ['Tanrıların ve insanların başka şeylere dönüştüğü 250 öykü.', '250 tales of gods and people changing form.'],
      ["Roma'nın kuzey komşularını anlatan kısa bir gözlem.", "A short account of Rome's northern neighbours."]
    ]
    e.onclick = x => {
      const i = x.target.closest('[data-i]')?.dataset.i
      if (i !== undefined) ayarla(id, { kitap: durum[id].kitap === +i ? -1 : +i })
    }
    return {
      e,
      g: s => {
        e.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', s.kitap === i))
        e.querySelector('.k-not').textContent =
          s.kitap >= 0
            ? T(o[s.kitap])
            : T([
                'Seçtiğin kitap raftan çıkar, yeri ışıkla gösterilir.',
                'The book you pick slides out and its spot lights up.'
              ])
      }
    }
  },
  hava: c => {
    const H = [
        ['gunesli', ['Güneşli', 'Sunny'], 'gunes'],
        ['bulutlu', ['Bulutlu', 'Cloudy'], 'bulut'],
        ['yagmurlu', ['Yağmurlu', 'Rainy'], 'yagmur']
      ],
      e = el(
        `<fieldset class="k-opt k-hava"><legend>${T(c.ad)}</legend><div>${H.map(h => `<button type="button" data-h="${h[0]}">${ikon(h[2], 26)}${T(h[1])}</button>`).join('')}</div></fieldset>`
      )
    e.onclick = x => {
      const h = x.target.closest('[data-h]')?.dataset.h
      h && genelAyarla({ hava: h })
    }
    return {
      e,
      g: () => e.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === genel.hava))
    }
  },
  dolap: (c, id) => {
    const e = el(
        `<div class="k-dolap"><button type="button" class="k-act ana" data-ac><span></span><i></i></button><h3>${T(['Askıdan bir kıyafet seç', 'Pick something from the rail'])}</h3><ul class="askilar">${KIYAFET.map(([ad, r, tp], i) => `<li><button type="button" data-i="${i}" style="--r:${r}" aria-label="${T(ad)}">${aski(tp)}<small></small></button></li>`).join('')}</ul><div class="secenek" hidden></div></div>`
      ),
      ku = e.querySelector('.secenek')
    let son = -2
    const kirlet = i => {
      const s = durum[id]
      ayarla(id, { kirli: [...s.kirli, i], secili: -1, utulu: s.utulu.filter(v => v !== i) })
      cal('kapa')
      const n = durum[id].kirli.length
      setTimeout(
        () =>
          n >= 4
            ? olay(['Kirli sepeti doldu.', 'The laundry basket is full.'], {
                ad: ['Çamaşır makinesini başlat', 'Start the washing machine'],
                yap: yikamayiBaslat
              })
            : olay([
                `${KIYAFET[i][0][0]} sepete gitti. Sepette ${n} parça var.`,
                `${KIYAFET[i][0][1]} went to the basket. ${n} in there now.`
              ]),
        1300
      )
    }
    e.onclick = x => {
      const s = durum[id],
        i = x.target.closest('[data-i]')?.dataset.i,
        a = x.target.closest('[data-a]')?.dataset.a
      if (x.target.closest('[data-ac]')) ayarla(id, { acik: !s.acik, secili: -1 })
      if (i !== undefined) ayarla(id, { acik: true, secili: s.secili === +i ? -1 : +i })
      if (!a) return
      const k = s.secili,
        ad = KIYAFET[k][0]
      if (a === 'temiz') {
        ayarla(id, { secili: -1 })
        olay([`${ad[0]} temiz olarak askıya döndü.`, `${ad[1]} is back on the rail as clean.`])
      }
      if (a === 'kirli') kirlet(k)
      if (a === 'utu') {
        ayarla(id, { utulu: s.utulu.includes(k) ? s.utulu : [...s.utulu, k] })
        olay([`${ad[0]} buharla ütülendi.`, `${ad[1]} has been steamed.`])
      }
      if (a === 'kuru') {
        ayarla(id, { kuru: s.kuru.includes(k) ? s.kuru.filter(v => v !== k) : [...s.kuru, k] })
      }
      if (a === 'kombin') {
        const uy = {
          0: [1, 6],
          1: [0, 6],
          2: [3, 6],
          3: [7, 6],
          4: [2, 5],
          5: [1, 6],
          6: [1, 0],
          7: [3, 6],
          8: [3, 6]
        }[k].filter(v => !s.kirli.includes(v) && !s.yikanan.includes(v))
        ku.querySelector('p').textContent = uy.length
          ? T([
              `24 derece ve ${genel.hava === 'yagmurlu' ? 'yağmurlu' : 'açık'}: ${uy.map(v => KIYAFET[v][0][0].toLocaleLowerCase('tr')).join(' ve ')} ile giy.`,
              `24 degrees and ${genel.hava === 'yagmurlu' ? 'rainy' : 'clear'}: wear it with the ${uy.map(v => KIYAFET[v][0][1].toLowerCase()).join(' and ')}.`
            ])
          : T([
              'Uyan parçalar sepette, önce çamaşır yıkayalım.',
              'The matching pieces are in the basket, wash them first.'
            ])
      }
    }
    return {
      e,
      g: s => {
        e.querySelector('[data-ac] span').textContent = s.acik
          ? T(['Kapıları kapat', 'Close the doors'])
          : T(['Dolabı aç', 'Open the wardrobe'])
        e.querySelectorAll('[data-i]').forEach((b, i) => {
          const k = s.kirli.includes(i),
            y = s.yikanan.includes(i)
          b.disabled = k || y
          b.setAttribute('aria-pressed', s.secili === i)
          b.querySelector('small').textContent = k
            ? T(['Sepette', 'In basket'])
            : y
              ? T(['Yıkanıyor', 'Washing'])
              : s.kuru.includes(i)
                ? T(['Kuru temizleme', 'Dry clean'])
                : s.utulu.includes(i)
                  ? T(['Ütülü', 'Pressed'])
                  : ''
        })
        if (s.secili !== son) {
          son = s.secili
          ku.hidden = son < 0
          if (son >= 0)
            ku.innerHTML = `<h3>${T(KIYAFET[son][0])}</h3><p aria-live="polite">${T(['Nasıl, temiz mi?', 'Is it clean?'])}</p><div class="ikili"><button type="button" data-a="temiz">${ikon('tik', 22)}${T(['Temiz', 'Clean'])}</button><button type="button" data-a="kirli">${ikon('sepet', 22)}${T(['Kirli', 'Dirty'])}</button></div><div class="uclu"><button type="button" data-a="utu">${ikon('utu', 20)}${T(['Ütüle', 'Press'])}</button><button type="button" data-a="kombin">${ikon('yildiz', 20)}${T(['Kombin öner', 'Suggest outfit'])}</button><button type="button" data-a="kuru">${ikon('yaprak', 20)}${T(['Kuru temizlemeye ayır', 'Dry clean'])}</button></div>`
        }
        const kb = ku.querySelector('[data-a=kuru]')
        kb?.setAttribute('aria-pressed', s.kuru.includes(s.secili))
      }
    }
  },
  sepet: c => {
    const e = el(
      `<div class="k-liste k-sepet"><h3>${T(c.ad)}</h3><div class="k-doluluk" role="img"><i></i></div><ul></ul><button type="button" class="k-act ana"><span>${T(['Çamaşır makinesini başlat', 'Start the washing machine'])}</span></button></div>`
    )
    e.querySelector('.k-act').onclick = yikamayiBaslat
    e.querySelector('ul').onclick = x => {
      const i = x.target.dataset.c
      if (i !== undefined) ayarla('dolap', { kirli: durum.dolap.kirli.filter(v => v !== +i) })
    }
    return {
      e,
      g: () => {
        const k = durum.dolap.kirli
        e.querySelector('.k-doluluk').setAttribute('aria-label', T([`${k.length} parça`, `${k.length} items`]))
        e.querySelector('i').style.width = Math.min(100, k.length * 25) + '%'
        e.querySelector('ul').innerHTML = k.length
          ? k
              .map(
                i =>
                  `<li><span>${T(KIYAFET[i][0])}</span><button type="button" data-c="${i}">${T(['Geri as', 'Hang back'])}</button></li>`
              )
              .join('')
          : `<li>${T(['Sepet boş. Dolaptan bir kıyafeti kirli olarak işaretle.', 'The basket is empty. Mark something in the wardrobe as dirty.'])}</li>`
        e.querySelector('.k-act').disabled = !k.length
      }
    }
  }
}
const KALIP = {
  ceket: 'M22 18 9 24l3 25 6-1v12h11l1-34 1 34h11V48l6 1 3-25-13-6-8 9z',
  gomlek: 'M22 18 10 24l1 24h6v12h26V48h6l1-24-12-6-8 6z',
  kaban: 'M22 18 9 24l3 26 5-1-2 14h30l-2-14 5 1 3-26-13-6-8 7z',
  tisort: 'M22 18 8 25l5 12 6-2v25h22V35l6 2 5-12-14-7c-3 5-13 5-16 0z',
  elbise: 'M23 18l-3 2 4 16-9 27h30l-9-27 4-16-3-2c-3 5-11 5-14 0z',
  kazak: 'M21 18 9 25l2 27h7v7h24v-7h7l2-27-12-7c-4 3-14 3-18 0z',
  pantolon: 'M19 19h22l3 44H33l-3-28-3 28H16z'
}
const aski = t =>
  `<svg viewBox="0 0 60 64" aria-hidden="true"><path d="M30 12c0-6 7-4 5-9M30 12 8 24M30 12l22 12" fill="none" stroke="#c79a5e" stroke-width="2.500" stroke-linecap="round"/><path d="${KALIP[t]}" fill="var(--r)" stroke="#0e1a2b" stroke-opacity=".18"/></svg>`
// Bir cihazın panelini kurar. Dönen fonksiyon dinleyicileri temizler.
export function panelKur(kok, id, { baslik = true, kisa = 0, guc: gucDugme = true } = {}) {
  const c = CIHAZ[id]
  let l = [],
    ac = true,
    raf,
    hepsi = false
  const guncel = () => l.forEach(k => k.g(durum[id]))
  const ciz = () => {
    kok.innerHTML = ''
    kok.classList.add('panel')
    l = []
    if (baslik) {
      const b = el(
        `<header class="k-bas"><p>${T(ODALAR[c.oda].ad)}</p><h2 tabindex="-1">${T(c.baslik || c.ad)}</h2></header>`
      )
      kok.append(b)
    }
    if (gucDugme && 'on' in c.durum && !c.kontrol.some(k => k.k === 'on')) {
      const p = el(
        `<button type="button" class="k-guc" role="switch" aria-label="${T(c.ad)}"><span class="k-guc-i">${ikon('guc', 26)}</span><span><b></b><small></small></span></button>`
      )
      p.onclick = () => {
        guce(id, !durum[id].on)
        cal(durum[id].on ? 'ac' : 'kapa')
      }
      kok.append(p)
      l.push({
        g: s => {
          p.setAttribute('aria-checked', !!s.on)
          p.querySelector('b').textContent = s.on ? T(['Açık', 'On']) : T(['Kapalı', 'Off'])
          p.querySelector('small').textContent =
            s.bitis > Date.now()
              ? T([
                  `${Math.ceil((s.bitis - Date.now()) / 6e4)} dk sonra kapanır`,
                  `Off in ${Math.ceil((s.bitis - Date.now()) / 6e4)} min`
                ])
              : c.watt
                ? sayi(guc(id), guc(id) % 1 ? 1 : 0) + ' W'
                : ''
        }
      })
    }
    // Çok ayarı olan cihazda önce en çok kullanılanlar görünür, kalanı düğmeyle açılır
    const cok = kisa && c.kontrol.length > kisa + 1,
      ek = el('<div class="k-ek"></div>')
    c.kontrol.forEach((k, i) => {
      const t = TIP[k.t](k, id)
      ;(cok && i >= kisa ? ek : kok).append(t.e)
      l.push(t)
    })
    if (cok) {
      const b = el(
          `<button type="button" class="k-hepsi" aria-expanded="${hepsi}"><span></span>${ikon('asagi', 20)}</button>`
        ),
        yaz = () => {
          ek.hidden = !hepsi
          b.setAttribute('aria-expanded', hepsi)
          b.firstElementChild.textContent = hepsi
            ? T(['Daha az göster', 'Show less'])
            : T([
                `Tüm ayarlar (${c.kontrol.length - kisa} ayar daha)`,
                `All settings (${c.kontrol.length - kisa} more)`
              ])
        }
      b.onclick = () => {
        hepsi = !hepsi
        yaz()
        guncel()
      }
      yaz()
      kok.append(ek, b)
    }
    const bag = {
      dolap: 'sepet',
      sepet: 'camasir',
      camasir: 'kurutucu',
      ocak: 'aspirator',
      zil: 'kilit',
      tv: 'soundbar',
      kahve: 'buzdolabi'
    }[id]
    if (bag) {
      const b = el(
        `<button type="button" class="k-bag">${T(['Bağlı cihaz', 'Linked device'])}: ${T(CIHAZ[bag].ad)}${ikon('sag', 18)}</button>`
      )
      b.onclick = () => dispatchEvent(new CustomEvent('ozd-cihaz', { detail: bag }))
      kok.append(b)
    }
    guncel()
  }
  const kare = t => {
    if (!ac) return
    for (const k of l) k.kare?.(t / 1000)
    raf = setTimeout(() => requestAnimationFrame(kare), 90)
  }
  ciz()
  if (l.some(k => k.kare)) requestAnimationFrame(kare)
  const a = dinle(
      (t, i) => (t === 'genel' || i === id || (['sepet', 'dolap', 'camasir'].includes(id) && i === 'dolap')) && guncel()
    ),
    b = dilDegisince(ciz),
    z = setInterval(guncel, 15000)
  return () => {
    ac = false
    clearTimeout(raf)
    clearInterval(z)
    a()
    b()
    kok.innerHTML = ''
  }
}
// Kısa durum yazısı: kartlarda ve listelerde kullanılır. Her sayı neyi ölçtüğünü de söyler
export function ozet(id) {
  const c = CIHAZ[id],
    s = durum[id],
    yuzde = v => T([`%${v}`, `${v}%`])
  if (id === 'dolap') {
    const n = KIYAFET.length - s.kirli.length - s.yikanan.length
    return T([`${n} parça askıda`, `${n} on the rail`])
  }
  if ('kilitli' in s) return s.kilitli ? T(['Kilitli', 'Locked']) : T(['Kilit açık', 'Unlocked'])
  if (c.tur === 'perde') return s.acik ? T([`%${s.acik} açık`, `${s.acik}% open`]) : T(['Kapalı', 'Closed'])
  if (s.on === false) return T(['Kapalı', 'Off'])
  if (id === 'tv' || id === 'soundbar') return T(['Ses', 'Volume']) + ' ' + yuzde(s.ses)
  if (id === 'somine') return T(['Alev', 'Flame']) + ' ' + yuzde(s.alev)
  if (typeof s.isi === 'number' && s.isi) {
    const d = sayi(s.isi, s.isi % 1 ? 1 : 0) + ' °C'
    return id === 'termostat' || id.startsWith('klima') ? T(['Hedef', 'Target']) + ' ' + d : d
  }
  if (s.bri !== undefined) return T(['Parlaklık', 'Brightness']) + ' ' + yuzde(s.bri)
  return s.on ? T(['Açık', 'On']) : T(['Hazır', 'Ready'])
}
