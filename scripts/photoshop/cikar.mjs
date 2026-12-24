// Siteyi Chrome'da açar, bölümlerin katmanlarını okur, görselleri 2 kat çözünürlükte kaydeder.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { ac } from '../cek.mjs'

const OKU = readFileSync(fileURLToPath(new URL('oku.js', import.meta.url)), 'utf8')
const HARF = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
  '²': '2',
  '₺': 'tl'
}
// Katman ve dosya adları küçük harfle ve Türkçe karakter olmadan yazılır
export const ascii = s =>
  String(s)
    .toLocaleLowerCase('tr')
    .replace(/[^\x20-\x7e]/g, c => HARF[c] ?? ' ')
    .replace(/[:\\/|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
export const dosyaAdi = s =>
  ascii(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const ozet = v => createHash('md5').update(v).digest('hex').slice(0, 10)

// Yakalanan öğe dışında her şey gizlenir
const YK = `html.oku *, html.oku *::before, html.oku *::after { transition: none !important }
html.yk, html.yk body { background: transparent !important } html.yk * { visibility: hidden !important }
html.yk .yk-sec, html.yk .yk-sec * { visibility: visible !important } html.yk .yk-sec { box-shadow: none !important }
html.yk .yk-ust:not(.yk-duz) { border-radius: 0 !important; clip-path: none !important }
html.yk-cam .yk-sec * { visibility: hidden !important } html .yk-yok.yk-yok, html.yk .yk-sec .yk-yok.yk-yok, html.yk .yk-sec .yk-yok.yk-yok * { visibility: hidden !important }
.imlec, .bildirimler { display: none !important }`

export async function ac2({ w, h, tarih = '2026-12-29T10:30:00', gece = false, az = false, dpr = 2, depo = {} }) {
  const p = await ac({ w, h, dpr, dokun: w < 800, reducedMotion: az ? 'reduce' : 'no-preference' })
  await p.s.addInitScript(
    ([g, d, tarih]) => {
      // Site her seferinde aynı saatte açılır: 29 Aralık 2026, 10:30
      const G = Date,
        bas = new G(tarih).getTime()
      window.Date = class extends G {
        constructor(...a) {
          if (a.length) super(...a)
          else super(bas + performance.now())
        }
        static now() {
          return bas + performance.now()
        }
      }
      sessionStorage.setItem('ozd-giris', '1')
      if (!localStorage.getItem('ozd-aksam')) localStorage.setItem('ozd-aksam', g ? '1' : '0')
      for (const k in d) if (localStorage.getItem(k) === null) localStorage.setItem(k, d[k])
    },
    [gece, depo, tarih]
  )
  return p
}
export async function hazir(s, url) {
  await s.goto(/^\w+:/.test(url) ? url : (process.env.U || 'http://localhost:5173/') + url)
  await s.waitForFunction('!document.querySelector("#yukleyici")', null, { timeout: 90000 })
  await s.addStyleTag({ content: YK })
  await s.evaluate(OKU)
  await s.evaluate(() => document.fonts.ready)
}
// Tembel görseller insin, açılış hareketleri bitsin diye sayfa bir kez baştan sona kaydırılır
export async function gezdir(s) {
  await s.evaluate(async () => {
    document.querySelectorAll('[data-b]').forEach(e => e.classList.add('b-gor', 'b-bitti'))
    document.querySelectorAll('[data-g]').forEach(e => e.classList.add('g-gor'))
    document.querySelectorAll('.b-k').forEach(s => s.replaceWith(s.textContent))
    document.querySelectorAll('.b-hazir').forEach(e => e.normalize())
    const y = document.documentElement.scrollHeight
    for (let i = 0; i < y; i += innerHeight * 0.7) {
      scrollTo(0, i)
      await new Promise(r => setTimeout(r, 160))
    }
    scrollTo(0, 0)
    await new Promise(r => setTimeout(r, 500))
    await Promise.race([
      Promise.all([...document.images].filter(i => i.offsetWidth).map(i => i.decode().catch(() => {}))),
      new Promise(r => setTimeout(r, 4000))
    ])
  })
}

async function yakala(s, n, K, sabit) {
  const k = await s.evaluate(
    async ({ yk, cam, duz, css, tasan = 0, sabit }) => {
      const e = document.querySelector(`[data-${cam ? 'cam' : 'yk'}="${yk}"]`),
        H = document.documentElement
      if (!e) return null
      if (!sabit) {
        e.scrollIntoView({ block: 'center', behavior: 'instant' })
        await new Promise(r => setTimeout(r, 60))
      }
      if (!cam) {
        for (const x of e.querySelectorAll('*'))
          if (getComputedStyle(x).visibility === 'hidden') x.classList.add('yk-yok')
        for (let x = e; x; x = x.parentElement) x.classList.add('yk-ust')
      }
      e.querySelectorAll(`[data-haric="${yk}"]`).forEach(x => x.classList.add('yk-yok'))
      if (duz) e.classList.add('yk-duz')
      if (css) {
        const c = document.createElement('style')
        c.id = 'yk-css'
        c.textContent = css
        document.head.append(c)
      }
      H.classList.add('oku', cam ? 'yk-cam' : 'yk')
      e.classList.add('yk-sec')
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      const b = e.getBoundingClientRect(),
        r = { x0: b.left - tasan, y0: b.top - tasan, x1: b.right + tasan, y1: b.bottom + tasan }
      // Taşan kısım, onu kırpan üst öğenin sınırında biter
      for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) {
        const c = getComputedStyle(x)
        if (c.overflow === 'visible' || (cam && c.position === 'fixed')) continue
        const q = x.getBoundingClientRect()
        r.x0 = Math.max(r.x0, q.left)
        r.y0 = Math.max(r.y0, q.top)
        r.x1 = Math.min(r.x1, q.right)
        r.y1 = Math.min(r.y1, q.bottom)
      }
      return {
        x: r.x0,
        y: r.y0,
        w: r.x1 - r.x0,
        h: r.y1 - r.y0,
        kok:
          document.querySelector('[data-kok]').dataset.kok === 'ekran'
            ? 0
            : document.querySelector('[data-kok]').getBoundingClientRect().top,
        W: innerWidth,
        H: innerHeight
      }
    },
    { ...n, sabit }
  )
  if (!k) return false
  const x0 = Math.max(0, Math.floor(k.x + 0.02)),
    y0 = Math.max(0, Math.floor(k.y + 0.02)),
    x1 = Math.min(k.W, Math.ceil(k.x + k.w - 0.02)),
    y1 = Math.min(k.H, Math.ceil(k.y + k.h - 0.02)),
    bos = x1 - x0 < 1 || y1 - y0 < 1
  const png = bos
    ? null
    : await s.screenshot({ clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, omitBackground: !n.cam })
  await s.evaluate(() => {
    document.documentElement.classList.remove('oku', 'yk', 'yk-cam')
    document.getElementById('yk-css')?.remove()
    document
      .querySelectorAll('.yk-sec,.yk-yok,.yk-ust,.yk-duz')
      .forEach(e => e.classList.remove('yk-sec', 'yk-yok', 'yk-ust', 'yk-duz'))
  })
  if (bos) return false
  Object.assign(n, { x: x0, y: Math.round(y0 - k.kok), w: x1 - x0, h: y1 - y0 })
  let im = sharp(png)
  const st = await im.stats()
  if (st.channels.length === 4 && st.channels[3].max < 6) return false
  const sade = st.channels.length < 4 || st.isOpaque || st.channels[3].min > 250,
    ad = `${dosyaAdi(n.ad)}-${ozet(png)}.${sade ? 'jpg' : 'png'}`
  if (!existsSync(K + ad))
    await (
      sade
        ? sharp(png).flatten({ background: '#fff' }).jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
        : sharp(png).png({ compressionLevel: 9 })
    ).toFile(K + ad)
  n.dosya = ad
  for (const q of ['yk', 'cam', 'css', 'duz', 'tasan', 'dx', 'dy', 'kendi']) delete n[q]
  return true
}

// Akıllı nesneler: içeriği aynı olan her yerde aynı dosya kullanılır (1 piksellik yuvarlama farkı aynı sayılır)
const KAYIT = {}
export const kayitAc = yol => {
  if (existsSync(yol)) Object.assign(KAYIT, JSON.parse(readFileSync(yol)))
}
export const kayitYaz = yol => writeFileSync(yol, JSON.stringify(KAYIT))
const yakin = (a, b) =>
  typeof a === 'number' && typeof b === 'number'
    ? Math.abs(a - b) < 1.3
    : a && b && typeof a === 'object' && typeof b === 'object'
      ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => yakin(a[k], b[k]))
      : a === b
function icerik(n, X, Y) {
  const o = {}
  for (const k in n)
    if (!['ad', 'durum', 'gizli', 'anahtar', 'golge', 'maske'].includes(k))
      o[k] =
        k === 'x'
          ? n.x - X
          : k === 'y'
            ? n.y - Y
            : k === 'c'
              ? n.c.map(q => icerik(q, X, Y))
              : k === 'yol'
                ? n.yol.map(a => a.n.map(p => p.map((v, i) => (v === null ? null : v - (i % 2 ? Y : X)))))
                : n[k]
  if (n.t === 's') o.dosya = n.anahtar
  return o
}
// Aynı adda ama farklı içerikte ikinci bir parça çıkarsa adına geçtiği yer eklenir: asistan, asistan-mobil
function parca(n, yer) {
  // Kayıttan okunan nesnede boş alanlar durmaz; karşılaştırma için bu da aynı hâle getirilir
  const o = JSON.parse(JSON.stringify(icerik({ t: 's', x: n.x, y: n.y, w: n.w, h: n.h, c: n.c }, n.x, n.y))),
    ad = dosyaAdi(n.anahtar.replace(/-\d+x\d+$/, ''))
  for (const k in KAYIT) if (yakin(KAYIT[k], o)) return k
  const aday = [ad, ...yer.map(y => `${ad}-${y}`)]
  let k = aday.find(a => !KAYIT[a])
  for (let i = 2; !k; i++) if (!KAYIT[`${aday[aday.length - 1]}-${i}`]) k = `${aday[aday.length - 1]}-${i}`
  KAYIT[k] = o
  return k
}
// Sayfadaki akıllı nesnelere içten dışa dosya adı verir
export const parcala = (n, yer) => {
  n.c?.forEach(q => parcala(q, n.w && q.t === 'g' ? [...yer, `${yer[yer.length - 1]}-${dosyaAdi(q.ad)}`] : yer))
  if (n.t === 's') n.anahtar = parca(n, yer)
  return n
}
async function isle(s, L, K, sabit) {
  const o = []
  for (const n of L) {
    if (n.t === 'i' && !(await yakala(s, n, K, sabit))) continue
    if (n.c) {
      n.c = await isle(s, n.c, K, sabit)
      if (!n.c.length) continue
    }
    n.ad = ascii(n.ad)
    o.push(n)
  }
  // Aynı grupta iki katman aynı adı taşımaz; numara eklenmez, listede içeriğine göre adlandırılır
  const ayni = o.map(n => n.ad).filter((a, i, T) => T.indexOf(a) !== i)
  if (ayni.length) console.log('  AYNI AD:', [...new Set(ayni)].join(', '))
  return o
}

// Bir bölümü okur → { ad, h, c: alttan üste katmanlar }
export async function bolum(s, K, b, sira = 0) {
  const c = []
  let r
  for (const p of b.parcalar || [b]) {
    if (p.y !== undefined) {
      await s.evaluate(y => {
        const h = typeof y === 'string' ? eval(y) : y
        window.__lenis?.stop?.()
        scrollTo({ top: h, behavior: 'instant' })
      }, p.y)
      await s.waitForTimeout(p.bekle || 500)
    }
    if (p.once) {
      await s.evaluate(p.once)
      await s.waitForTimeout(p.bekle || 500)
    }
    r = await s.evaluate(
      ({ sec, sira, ad, L, ekran }) => {
        const k = document.querySelectorAll(sec)[sira]
        if (!k) return null
        document.documentElement.classList.add('oku')
        const v = window.__oku(k, L, { gen: innerWidth, ekran })
        document.documentElement.classList.remove('oku')
        const b = k.getBoundingClientRect(),
          ust = (k.closest('section') || k).getBoundingClientRect()
        return {
          v,
          h: b.height,
          t: b.top + scrollY,
          kt: ust.top + scrollY,
          kb: ust.bottom + scrollY,
          ad: ad.includes('=>') ? eval(ad)(k) : ad
        }
      },
      { sec: b.sec, sira, ad: b.ad, L: p.katmanlar, ekran: !!b.ekran }
    )
    if (!r) {
      console.log('  YOK', b.sec)
      return null
    }
    c.unshift(...(await isle(s, r.v, K, p.sabit)))
  }
  return {
    t: 'g',
    ad: ascii(r.ad),
    ...(b.durum ? { durum: b.durum } : {}),
    ...(b.gizli ? { gizli: true } : {}),
    h: b.boy || Math.round(r.h),
    sabit: !!b.boy,
    ust: r.t,
    kapUst: r.kt,
    kapAlt: r.kb,
    c
  }
}
export const kaydir = (d, dy) => {
  const f = n => {
    if (n.y !== undefined) n.y += dy
    if (n.maske) n.maske.y += dy
    if (n.yol)
      n.yol.forEach(a =>
        a.n.forEach(p => {
          for (let i = 1; i < 6; i += 2) if (p[i] !== null) p[i] = Math.round((p[i] + dy) * 100) / 100
        })
      )
    n.c?.forEach(f)
  }
  f(d)
  return d
}
// İkonların çizgileri SVG dosyasına yazılır; Photoshop'a akıllı nesne olarak girer
export function svgYap(d, K) {
  const f = n => {
    n.c?.forEach(f)
    if (n.t !== 'p' || !n.ikon) return
    const N = n.yol.flatMap(a => a.n),
      T = n.stil || [{ cizgi: n.cizgi, kal: n.kal, dolgu: n.dolgu, op: 100 }],
      p = Math.max(...T.map(q => (q.cizgi ? q.kal / 2 : 0))) + 0.5,
      sinir = i => {
        const v = N.flatMap(q => [q[i], q[i + 2], q[i + 4]]).filter(v => v !== null)
        return [Math.floor(Math.min(...v) - p), Math.ceil(Math.max(...v) + p)]
      },
      [x0, x1] = sinir(0),
      [y0, y1] = sinir(1),
      s = v => +v.toFixed(2),
      P = (q, i) => `${s(q[i] - x0)} ${s(q[i + 1] - y0)}`,
      parca = (a, b) =>
        a[4] === null && b[2] === null
          ? `L${P(b, 0)}`
          : `C${P(a, a[4] === null ? 0 : 4)} ${P(b, b[2] === null ? 0 : 2)} ${P(b, 0)}`,
      oge = T.map(() => [])
    for (const a of n.yol) {
      const L = a.n,
        d = `M${P(L[0], 0)}${L.slice(1)
          .map((q, i) => parca(L[i], q))
          .join('')}${a.k ? parca(L[L.length - 1], L[0]) + 'Z' : ''}`
      const o = oge[a.s || 0]
      if (a.o && o.length) o[o.length - 1] += d
      else o.push(d)
    }
    const g = `<svg xmlns="http://www.w3.org/2000/svg" width="${x1 - x0}" height="${y1 - y0}" viewBox="0 0 ${x1 - x0} ${y1 - y0}">${T.map(
      (q, i) =>
        `<g fill="${q.dolgu ? '#' + q.dolgu : 'none'}" fill-rule="evenodd"${
          q.cizgi ? ` stroke="#${q.cizgi}" stroke-width="${q.kal}" stroke-linecap="round" stroke-linejoin="round"` : ''
        }${q.op < 99.5 ? ` opacity="${q.op / 100}"` : ''}>${oge[i].map(d => `<path d="${d}"/>`).join('')}</g>`
    ).join('')}</svg>`
    n.svg = `ikon-${ozet(g)}.svg`
    if (!existsSync(K + n.svg)) writeFileSync(K + n.svg, g)
    Object.assign(n, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 })
  }
  f(d)
  return d
}
export const say = d => (d.t === 'g' ? d.c.reduce((a, q) => a + say(q), 1) : 1)
export const klasor = k => {
  mkdirSync(k, { recursive: true })
  return k
}

// Telefon ekranı: bütün gruplar aynı 390×844 ekranın içindedir.
// ustte: açılınca her şeyin üstüne gelen grup. tek: grupsuz duran tek katman (ekranın zemini)
export async function ekran(s, K, p, W, H) {
  const c = []
  for (const b of p.gruplar) {
    const g = await bolum(s, K, { ...b, ekran: true, boy: H, parcalar: undefined })
    if (g) {
      for (const k of ['ust', 'kapUst', 'kapAlt', 'sabit', 'h']) delete g[k]
      if (b.ustte) c.unshift(g)
      else c.push(...(b.tek ? g.c : [g]))
    }
  }
  return { ad: ascii(p.ad), dosya: p.dosya, w: W, h: H, zemin: 'F3EAD9', c: c.reverse() }
}
// Bir sayfanın bütün bölümlerini alt alta dizer
export async function sayfa(s, K, p, menu, W) {
  const L = [],
    c = []
  let y = 0,
    once = null
  for (const b of p.bolumler)
    for (let i = 0, n = b.her ? await s.evaluate(q => document.querySelectorAll(q).length, b.her) : 1; i < n; i++) {
      const g = await bolum(s, K, b.her ? { ...b, sec: b.her } : b, i)
      if (g) L.push(g)
    }
  for (const g of L) {
    // Bölümler arasındaki boşluk, ait olduğu bölümün zeminiyle dolar
    const bos = once && !once.sabit && !g.sabit ? Math.max(0, Math.round(g.ust - once.ust - once.h)) : 0,
      zemin = q => q.c.find(n => n.ad === 'zemin' && n.t === 'r'),
      sinir = !bos ? 0 : once.kapAlt <= g.kapUst + 1 ? Math.round(once.kapAlt - once.ust - once.h) : Math.round(bos / 2)
    if (bos) {
      const a = zemin(once),
        z = zemin(g)
      if (a) a.h += sinir
      if (z) {
        z.y -= bos - sinir
        z.h += bos - sinir
      }
    }
    y += bos
    g.y0 = y
    y += g.h
    once = g
    c.push(g)
  }
  c.forEach(g => {
    kaydir(g, g.y0)
    for (const k of ['ust', 'kapUst', 'kapAlt', 'sabit', 'y0', 'h']) delete g[k]
  })
  return { ad: ascii(p.ad), dosya: p.dosya, w: W, h: y, zemin: 'F3EAD9', c: [...c.reverse(), ...(menu ? [menu] : [])] }
}
