// Wireframe: aynı yerleşimin gri tonlu hâli. Görseller çarpılı gri kutu, açıklamalar gri çizgi, butonlar düz kutu olur.
// node scripts/photoshop/taslak.mjs <uret.mjs çıktısı>
import { readFileSync, writeFileSync } from 'node:fs'
import { svgYap } from './cikar.mjs'
const C = process.argv[2] + '/',
  GRI = {
    yazi: '2B2B2B',
    soluk: '8A8A8A',
    cubuk: 'C9C9C9',
    gorsel: 'E3E3E3',
    cizgi: 'B4B4B4',
    koyu: '4D4D4D',
    zemin: 'FFFFFF',
    bant: 'F4F4F4'
  }
const parlak = h =>
  (parseInt(h.slice(0, 2), 16) * 0.3 + parseInt(h.slice(2, 4), 16) * 0.59 + parseInt(h.slice(4, 6), 16) * 0.11) / 255
const KOSESIZ = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0]
  ],
  yuv = v => Math.round(v * 100) / 100
// Köşesi yuvarlak kutunun yolu
function yol({ x, y, w, h, q = KOSESIZ }) {
  const k = 0.4477,
    X = x + w,
    Y = y + h,
    [a, b, c, d] = q,
    n = (px, py, gx, gy, cx, cy) =>
      [px, py, gx ?? null, gy ?? null, cx ?? null, cy ?? null].map(v => (v === null ? v : yuv(v)))
  return {
    k: true,
    o: 0,
    n: [
      n(x + a[0], y, x + a[0] * k, y),
      n(X - b[0], y, null, null, X - b[0] * k, y),
      n(X, y + b[1], X, y + b[1] * k),
      n(X, Y - c[1], null, null, X, Y - c[1] * k),
      n(X - c[0], Y, X - c[0] * k, Y),
      n(x + d[0], Y, null, null, x + d[0] * k, Y),
      n(x, Y - d[1], x, Y - d[1] * k),
      n(x, y + a[1], null, null, x, y + a[1] * k)
    ]
  }
}
const duz = (x1, y1, x2, y2) => ({
  k: false,
  o: 0,
  n: [
    [x1, y1, null, null, null, null],
    [x2, y2, null, null, null, null]
  ].map(p => p.map(v => (v === null ? v : yuv(v))))
})
function gorsel(n) {
  const m = n.maske || n,
    q = m.q || KOSESIZ,
    r = i => q[i][0] * 0.293,
    s = i => q[i][1] * 0.293
  return {
    t: 'p',
    ad: n.ad,
    yol: [
      yol({ x: m.x + 0.5, y: m.y + 0.5, w: m.w - 1, h: m.h - 1, q }),
      duz(m.x + r(0), m.y + s(0), m.x + m.w - r(2), m.y + m.h - s(2)),
      duz(m.x + m.w - r(1), m.y + s(1), m.x + r(3), m.y + m.h - s(3))
    ],
    dolgu: GRI.gorsel,
    cizgi: GRI.cizgi,
    kal: 1.5,
    ikon: true,
    op: 100
  }
}
// Uzun metin yerine satır boyunda gri çubuklar
function cubuk(n) {
  const T = []
  let y = n.y,
    s = '',
    a = 0
  const ek = (b, i) => {
    const st = n.a.find(q => q.b <= i && i < q.s) || n.a[n.a.length - 1],
      w = b.trimEnd().length * st.boy * 0.49,
      h = Math.round(st.boy * 0.5)
    if (b.trim())
      T.push({
        x: Math.round(n.hiza === 'orta' ? n.x - w / 2 : n.hiza === 'sag' ? n.x - w : n.x),
        y: Math.round(y - h * 1.15),
        w: Math.round(w),
        h,
        q: Array(4).fill([2, 2])
      })
  }
  for (let i = 0; i <= n.m.length; i++) {
    const c = n.m[i]
    if (c === '\r' || c === '\x03' || i === n.m.length) {
      ek(s, a)
      if (i < n.m.length) {
        const st = n.a.find(q => q.b <= i + 1 && i + 1 < q.s) || n.a[n.a.length - 1]
        y += st.sat
      }
      s = ''
      a = i + 1
    } else s += c
  }
  return {
    t: 'p',
    ad: n.ad,
    yol: T.map(yol),
    dolgu: GRI.cubuk,
    op: 100,
    ...(n.durum ? { durum: n.durum } : {}),
    ...(n.gizli ? { gizli: true } : {})
  }
}
const UZUN = /^(aciklama|liste|bilgi|bilgiler|not|ders|sema yazi|plan yazi|kod yazi)$/
function cevir(n, koyu, ic) {
  const o = { ...n }
  delete o.golge
  if (n.durum === 'hover' || (n.gizli && n.t === 'g') || n.ad === 'oklar') return null
  if (n.t === 'g') {
    // Taslakta slider'ın tek hâli vardır; onun grubu açılır, katmanları bölümün içine düz girer
    o.c = n.c
      .flatMap(q => (q.t === 'g' && q.durum ? (q.gizli ? [] : q.c) : [q]))
      .map(q => cevir(q, false, false))
      .filter(Boolean)
    delete o.durum
    return o.c.length ? o : null
  }
  if (n.t === 's') {
    const z = n.c.find(q => q.ad === 'zemin'),
      k = z && z.t === 'r' && z.renk && z.op > 60 && parlak(z.renk) < 0.5
    o.anahtar = 'taslak-' + n.anahtar
    o.c = n.c.map(q => cevir(q, k, true)).filter(Boolean)
    if (n.op < 98) o.op = 100
    return o
  }
  if (n.t === 'i') {
    if (n.ad === 'zemin') {
      const m = n.maske || { ...n, q: Array(4).fill(n.h < 100 ? [n.h / 2, n.h / 2] : [0, 0]) }
      return {
        t: 'r',
        ad: n.ad,
        x: m.x,
        y: m.y,
        w: m.w,
        h: m.h,
        q: m.q,
        renk: GRI.zemin,
        op: 100,
        kenar: { w: 1.5, renk: GRI.cizgi, op: 100 }
      }
    }
    return { ...gorsel(n), ...(n.durum ? {} : {}) }
  }
  if (n.t === 'd')
    return n.ad === 'zemin' || n.ad === 'renk'
      ? { t: 'r', ad: n.ad, x: n.x, y: n.y, w: n.w, h: n.h, q: n.q || KOSESIZ, renk: GRI.bant, op: 100 }
      : null
  if (n.t === 'y') {
    if (UZUN.test(n.ad) && !ic) return cubuk(n)
    o.a = n.a.map(s => ({ ...s, renk: koyu ? 'FFFFFF' : GRI.yazi }))
    o.op = 100
    return o
  }
  if (n.t === 'p') {
    const boya = q => {
      if (q.cizgi) q.cizgi = koyu ? 'FFFFFF' : GRI.soluk
      if (q.dolgu) q.dolgu = koyu ? 'FFFFFF' : GRI.cizgi
      return q
    }
    if (n.stil) o.stil = n.stil.map(q => boya({ ...q, op: 100 }))
    else boya(o)
    o.op = 100
    return o
  }
  // Kutu
  if (n.renk)
    o.renk = ic
      ? parlak(n.renk) < 0.5
        ? GRI.koyu
        : GRI.zemin
      : n.ad === 'zemin'
        ? parlak(n.renk) < 0.5
          ? GRI.bant
          : GRI.zemin
        : parlak(n.renk) < 0.6
          ? GRI.soluk
          : GRI.bant
  o.op = n.renk ? 100 : n.op
  if (n.kenar) o.kenar = { ...n.kenar, renk: GRI.cizgi, op: 100 }
  else if (ic && o.renk === GRI.zemin && n.ad === 'zemin') o.kenar = { w: 1.5, renk: GRI.cizgi, op: 100 }
  return o
}
const kaydir = (n, dy) => {
  if (n.y !== undefined) n.y += dy
  if (n.maske) n.maske.y += dy
  n.yol?.forEach(a =>
    a.n.forEach(p => {
      for (let i = 1; i < 6; i += 2) if (p[i] !== null) p[i] = yuv(p[i] + dy)
    })
  )
  n.c?.forEach(c => kaydir(c, dy))
}
const alan = g => {
  let a = 1e9,
    b = -1e9
  const f = n => {
    if (n.t === 'r') {
      a = Math.min(a, n.y)
      b = Math.max(b, n.y + n.h)
    }
    if (n.t === 'i') {
      a = Math.min(a, n.y)
      b = Math.max(b, n.y + n.h)
    }
    if (n.t === 'd') {
      a = Math.min(a, n.y)
      b = Math.max(b, n.y + n.h)
    }
    n.c?.forEach(f)
  }
  g.c.forEach(f)
  return [a, b]
}
// İç sayfada aynı düzen tekrar eden odalardan ikisi yeterli
const SAYFA = [
  ['web-anasayfa', 'web anasayfa'],
  ['web-odalar', 'web odalar', ['menu', 'header', 'oda menu', 'salon', 'mutfak', 'footer']],
  ['mobil-anasayfa', 'mobil anasayfa'],
  ['mobil-menu', 'mobil menu'],
  ['mobil-oda', 'mobil oda']
]
const ARA = 200
let sol = 0,
  alt = 0,
  telefon = 0
for (const [dosya, ad, kalan] of SAYFA) {
  const d = JSON.parse(readFileSync(C + dosya + '.json'))
  d.ad = ad
  d.dosya = 'wireframe-' + dosya
  d.zemin = 'FFFFFF'
  if (kalan) {
    const L = [...d.c].reverse()
    let y = 0
    for (const g of L) {
      if (g.ad === 'menu') continue
      const [a, b] = alan(g)
      if (!kalan.includes(g.ad)) continue
      kaydir(g, y - a)
      y += b - a
    }
    d.c = d.c.filter(g => kalan.includes(g.ad))
    d.h = Math.round(y)
  }
  d.c = d.c.map(g => cevir(g)).filter(Boolean)
  // Telefon ekranları iç sayfanın altındaki boşluğa yan yana dizilir
  if (d.w > 1000) {
    Object.assign(d, { x: sol, y: 0 })
    sol += d.w + ARA
    alt = d.h + ARA
  } else Object.assign(d, { x: sol - ARA - 1440 + telefon++ * (d.w + 135), y: alt })
  writeFileSync(C + 'taslak-' + dosya + '.json', JSON.stringify(svgYap(d, C + 'kaynak/')))
  console.log(
    ad,
    d.w + 'x' + d.h,
    d.c
      .map(g => g.ad)
      .reverse()
      .join(', ')
  )
}
