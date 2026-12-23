// Enerji sayfasının açılışı: güneş gökyüzünde gezer, elektrik kuleye akar.
// Arka plan aynı karenin altı farklı ışıktaki hâlidir; saat değiştikçe kareler birbirine karışır.
// Güneş, ön plan maskesi sayesinde dağların ve kulenin arkasından geçer.
import { T, sayi, dilDegisince } from '../core/i18n.js'
import { dinle, genel } from '../core/store.js'
import { akis } from '../core/takip.js'
import { an, YUK, uretim } from '../core/enerji.js'
import { ikon } from '../ui/ikon.js'

const DOGUS = 6.6,
  BATIS = 17.4 // Antalya'da kış günü
const ISIK = [0, 0.2, 0.45, 0.7, 0.85, 1] // karelerin çekildiği ışık seviyesi: 0 gündüz, 1 gece
const yumusak = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Saat kayarken onluk adımlarla, şu anda ise cihazların gerçek toplamıyla yazar
const kw = (v, adim) =>
  Math.abs(v) < 1 ? `${sayi(Math.round((Math.abs(v) * 1000) / adim) * adim)} W` : `${sayi(Math.abs(v), 1)} kW`
const saatYaz = s => {
  const d = Math.round(s * 60) % 1440
  return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`
}
const simdiSaat = () => {
  const t = new Date()
  return t.getHours() + t.getMinutes() / 60
}
// Saatin karanlığı: şafakta 1'den 0'a, akşam 0'dan 1'e
const karanlik = s => (s < 12 ? 1 - yumusak(5.8, 8, s) : yumusak(15.6, 18.6, s))

// Evin nereden beslendiğini anlatan cümle
function cumle(a) {
  if (a.gunes > a.ev)
    return a.pil < -0.05
      ? ['Güneş evi besliyor, fazlası pile gidiyor.', 'The sun powers the house and charges the battery.']
      : [
          'Güneş evi besliyor, fazlası şebekeye satılıyor.',
          'The sun powers the house and the rest is sold to the grid.'
        ]
  if (a.pil > 0.05)
    return a.gunes > 0.05
      ? ['Güneş azaldı, eksiği pil tamamlıyor.', 'The sun is low, the battery fills the gap.']
      : ['Ev pilden besleniyor.', 'The house runs on the battery.']
  return a.gunes > 0.05
    ? ['Güneş ve şebeke evi birlikte besliyor.', 'The sun and the grid share the load.']
    : ['Ev şebekeden besleniyor.', 'The house runs on the grid.']
}

// Enerji sayfasının girişi: saat cetveli, güneşin yolu ve enerji akışı
export function gokyuzu({ azHareket }) {
  const kok = document.querySelector('#gokyuzu'),
    $ = s => kok.querySelector(s),
    B = import.meta.env.BASE_URL
  const dik = matchMedia('(max-aspect-ratio: 1/1)'),
    cetvel = $('#gk-saat-sec'),
    cisim = $('.gk-cisim'),
    akan = $('.gk-akis')
  let saat = simdiSaat(),
    canli = true,
    W = 1,
    H = 1,
    olcek = 1,
    kx = 0,
    ky = 0,
    son = ''

  // --- Kareler: önce o anki ışık iner, ötekiler sayfa açıldıktan sonra ---
  const katlar = [$('.gk-arka'), $('.gk-on')]
  const yol = i => `${B}img/zaman/${i}${dik.matches ? '-dik' : ''}.webp`
  // Günün altı ışık hâlinin görsellerini sırayla indirir
  function kareler() {
    katlar.forEach(k => {
      k.innerHTML = ISIK.map(() => '<img alt="" decoding="async">').join('')
    })
    $('.gk-on').style.setProperty(
      '--maske',
      `url(${new URL(`${B}img/zaman/on${dik.matches ? '-dik' : ''}.webp`, document.baseURI)})`
    )
    son = ''
    ciz()
    const hepsi = () => ISIK.forEach((_, i) => indir(i))
    document.readyState === 'complete' ? setTimeout(hepsi, 300) : addEventListener('load', () => setTimeout(hepsi, 300))
  }
  const indir = i =>
    katlar.forEach(k => {
      const g = k.children[i]
      if (g && !g.src) g.src = yol(i)
    })

  // --- Yerleşim: resim "cover" gibi yayılır, 27. katın yeri buradan bulunur ---
  function olc() {
    const r = kok.getBoundingClientRect(),
      d = dik.matches,
      rw = d ? 860 : 1920,
      rh = d ? 1529 : 1080,
      px = d ? 1 : 0.62,
      py = d ? 0.3 : 0.3
    W = r.width
    H = r.height
    olcek = Math.max(W / rw, H / rh)
    kx = (W - rw * olcek) * px + rw * olcek * (d ? 0.5 : 0.6605)
    ky = (H - rh * olcek) * py + rh * olcek * (d ? 0.388 : 0.339)
    kok.classList.add('yerlesti')
    kok.style.setProperty('--kx', kx + 'px')
    kok.style.setProperty('--ky', ky + 'px')
    kok.style.setProperty('--kg', rw * olcek * (d ? 0.105 : 0.046) + 'px')
    akan.setAttribute('viewBox', `0 0 ${W} ${H}`)
    cetvelCiz()
    son = ''
    ciz()
  }

  // --- Cetvel: günün üretimi ve tüketimi, üstünde gezilen saat ---
  function cetvelCiz() {
    const n = 96,
      y = v => 60 - (v / 3.4) * 56,
      nokta = f =>
        Array.from({ length: n + 1 }, (_, i) => `${((i / n) * 1000).toFixed(1)} ${y(f((i / n) * 24)).toFixed(1)}`)
    const yuk = s => {
      const k = (s - 0.5 + 24) % 24,
        i = Math.floor(k)
      return YUK[i] + (YUK[(i + 1) % 24] - YUK[i]) * (k - i)
    }
    $('.gk-egri').innerHTML =
      `<path class="gk-uretim" d="M0 60L${nokta(s => uretim(s)).join('L')}L1000 60z"/><path class="gk-yuk" d="M${nokta(yuk).join('L')}"/>`
  }

  // Seçili saate göre gökyüzünü, güneşi ve etiketleri yerleştirir
  function ciz() {
    const a = canli ? akis() : an(saat),
      k = karanlik(saat),
      i = Math.min(
        ISIK.length - 2,
        ISIK.findIndex((v, n) => k >= v && k <= ISIK[n + 1])
      ),
      t = (k - ISIK[i]) / (ISIK[i + 1] - ISIK[i])
    const koyu = k > 0.5 ? 'evet' : 'hayir'
    if (kok.dataset.koyu !== koyu) kok.dataset.koyu = koyu // üst menünün cam rengi
    const anahtar = `${i}|${t.toFixed(3)}`
    if (anahtar !== son) {
      son = anahtar
      indir(i)
      if (t > 0) indir(i + 1)
      for (const kat of katlar)
        [...kat.children].forEach((g, n) => {
          const o = n === i ? 1 : n === i + 1 ? t : 0
          g.style.opacity = o
          g.style.visibility = o ? 'visible' : 'hidden'
        })
    }
    // Güneş gündüz, ay gece aynı yayı izler
    const gunduz = saat > DOGUS - 0.35 && saat < BATIS + 0.35,
      q = gunduz ? (saat - DOGUS) / (BATIS - DOGUS) : ((saat - BATIS + 24) % 24) / (24 - BATIS + DOGUS)
    const d = dik.matches,
      ufuk = H * (d ? 0.5 : 0.55),
      tepe = H * (d ? 0.165 : 0.17),
      x = W * (0.03 + 0.94 * q),
      y = ufuk - Math.sin(Math.max(-0.12, Math.min(1.12, q)) * Math.PI) * (ufuk - tepe)
    cisim.style.transform = `translate(${x}px,${y}px)`
    cisim.classList.toggle('ay', !gunduz)
    const alcak = 1 - Math.min(1, Math.sin(Math.max(0, Math.min(1, q)) * Math.PI) * 1.7)
    cisim.style.setProperty('--alcak', alcak.toFixed(3))
    kok.classList.toggle('aksam', k > 0.35)
    // Hatlar: güneşten 27. kata, pil ve şebekeden kule boyunca yukarı
    const kutu = q => {
      const r = $(`[data-gk=${q}]`).getBoundingClientRect(),
        u = kok.getBoundingClientRect()
      return [r.left - u.left, r.top - u.top + r.height / 2]
    }
    const [bx, by] = kutu('pil'),
      [sx, sy] = kutu('sebeke'),
      yc = 14
    hat('gunes', a.gunes, `M${x} ${y}Q${(x + kx) / 2} ${Math.min(y, ky) - H * 0.05} ${kx} ${ky}`)
    hat('pil', a.pil, `M${bx} ${by}H${kx + 5 + yc}q-${yc} 0 -${yc} -${yc}V${ky}`)
    hat('sebeke', a.sebeke, `M${sx} ${sy}H${kx - 5 + yc}q-${yc} 0 -${yc} -${yc}V${ky}`)
    // Yazılar
    const adim = canli ? 1 : 10
    yaz('gunes', a.gunes > 0.02 ? kw(a.gunes, adim) : T(['Üretim yok', 'No output']))
    yaz('ev', kw(a.ev, adim))
    yaz('pil', T([`%${sayi(a.doluluk)}`, `${sayi(a.doluluk)}%`]))
    altYaz(
      'pil',
      a.pil > 0.05
        ? ['Pil besliyor', 'Battery in use']
        : a.pil < -0.05
          ? ['Pil doluyor', 'Charging']
          : ['Pil', 'Battery']
    )
    yaz('sebeke', Math.abs(a.sebeke) > 0.03 ? kw(a.sebeke, adim) : '0 W')
    altYaz('sebeke', a.sebeke < -0.03 ? ['Şebekeye satılan', 'Sold to the grid'] : ['Şebekeden', 'From the grid'])
    $('#gk-cumle').textContent = T(cumle(a))
    $('#gk-saat').textContent = saatYaz(saat)
    $('#gk-simdi').hidden = canli
    kok.style.setProperty('--s', saat / 24)
    cetvel.value = Math.round(saat * 60)
    cetvel.setAttribute('aria-valuetext', `${saatYaz(saat)}, ${T(cumle(a))}`)
  }
  const yaz = (k, m) => {
    const e = $(`[data-gk=${k}] b`)
    if (e.textContent !== m) e.textContent = m
  }
  const altYaz = (k, m) => {
    const e = $(`[data-gk=${k}] small`),
      y = T(m)
    if (e.textContent !== y) e.textContent = y
  }
  function hat(k, guc, yolu) {
    const g = $(`[data-hat=${k}]`),
      var_ = Math.abs(guc) > 0.05
    g.classList.toggle('var', var_)
    g.classList.toggle('ters', guc < 0)
    g.style.setProperty('--sure', `${Math.max(0.45, 2.2 - Math.abs(guc) * 0.55).toFixed(2)}s`)
    g.querySelectorAll('path').forEach(p => p.setAttribute('d', yolu))
  }

  // --- Denetim: cetvel, sahnede yana sürükleme, "şimdi" düğmesi ---
  let kare
  const git = (hedef, sure = 1400) => {
    cancelAnimationFrame(kare)
    const bas = saat,
      b = performance.now()
    if (azHareket) {
      saat = hedef
      return ciz()
    }
    const f = z => {
      const q = Math.min(1, (z - b) / sure),
        e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2
      saat = (bas + (hedef - bas) * e + 24) % 24
      // Şu ana varınca örnek günden evin gerçek değerlerine geçilir
      if (q === 1) {
        saat = hedef % 24
        canli = saat === simdiSaat()
      }
      ciz()
      if (q < 1) kare = requestAnimationFrame(f)
    }
    kare = requestAnimationFrame(f)
  }
  const sec = s => {
    cancelAnimationFrame(kare)
    canli = false
    saat = Math.min(23.99, Math.max(0, s))
    ciz()
  }
  cetvel.oninput = () => sec(cetvel.value / 60)
  let tut
  kok.addEventListener('pointerdown', e => {
    if (e.target.closest('button,a,input') || e.button) return
    tut = { x: e.clientX, s: saat, id: e.pointerId }
  })
  addEventListener('pointermove', e => {
    if (!tut || e.pointerId !== tut.id) return
    const f = ((e.clientX - tut.x) / W) * 24
    if (!tut.var && Math.abs(e.clientX - tut.x) < 6) return
    tut.var = true
    kok.classList.add('suruklu')
    sec(tut.s + f)
  })
  const birak = () => {
    tut = null
    kok.classList.remove('suruklu')
  }
  addEventListener('pointerup', birak)
  addEventListener('pointercancel', birak)
  const simdi = () => {
    const h = simdiSaat()
    git(h)
    setTimeout(
      () => {
        canli = true
        saat = simdiSaat()
        ciz()
      },
      azHareket ? 0 : 1450
    )
  }
  $('#gk-simdi').onclick = simdi

  dik.addEventListener('change', () => {
    kareler()
    olc()
  })
  new ResizeObserver(olc).observe(kok)
  dilDegisince(ciz)
  const hava = () => {
    kok.dataset.hava = genel.hava
  }
  dinle(() => {
    hava()
    if (canli || genel.hava) ciz()
  })
  hava()
  setInterval(() => {
    if (canli && !document.hidden) {
      saat = simdiSaat()
      ciz()
    }
  }, 3e4)
  $('[data-gk=gunes]').insertAdjacentHTML('afterbegin', ikon('gunes', 20))
  $('[data-gk=ev]').insertAdjacentHTML('afterbegin', ikon('ev', 22))
  $('[data-gk=pil]').insertAdjacentHTML('afterbegin', ikon('pil', 22))
  $('[data-gk=sebeke]').insertAdjacentHTML('afterbegin', ikon('enerji', 22))
  // Açılışta gün hızlıca akar ve şu ana gelir
  const h = simdiSaat()
  saat = azHareket ? h : h > 8 ? 5.2 : (h + 13) % 24
  canli = azHareket
  kareler()
  return {
    basla() {
      if (!azHareket) {
        git(h < saat ? h + 24 : h, 3200)
        setTimeout(() => {
          if (!tut && !canli) {
            canli = true
            saat = simdiSaat()
            ciz()
          }
        }, 3300)
      }
    }
  }
}
