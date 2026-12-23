// İletişim sayfasındaki haritayı çizer: Konyaaltı kıyısı, Beydağları'nın eşyükselti çizgileri, derinlik çizgileri, yollar ve yapılar.
// Çalıştır: node scripts/harita-uret.mjs  → src/parca/harita.html
import { writeFileSync } from 'node:fs'

const W = 1296,
  H = 640
let tohum = 27
const rast = (a = 0, b = 1) => {
  tohum = (tohum * 16807) % 2147483647
  return a + (tohum / 2147483647) * (b - a)
}
const y1 = n => Math.round(n * 10) / 10
const nokta = p => `${y1(p[0])} ${y1(p[1])}`

// Noktalardan geçen yumuşak eğri (Catmull-Rom), sık aralıklı örneklenir
function egri(p, adim = 12) {
  const c = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, d, e] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]]
    for (let k = 0; k < adim; k++) {
      const t = k / adim,
        f = j =>
          0.5 *
          (2 * b[j] +
            (d[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t +
            (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3)
      c.push([f(0), f(1)])
    }
  }
  return [...c, p.at(-1)]
}
// Az noktayla yumuşak SVG yolu: orta noktalardan geçen ikinci derece eğriler
function yol(p, kapali = false) {
  const o = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  if (kapali) {
    const l = [...p, p[0]]
    return `M${nokta(o(p.at(-1), p[0]))}` + p.map((q, i) => `Q${nokta(q)} ${nokta(o(q, l[i + 1]))}`).join('') + 'Z'
  }
  return (
    `M${nokta(p[0])}` +
    p
      .slice(1, -1)
      .map((q, i) => `Q${nokta(q)} ${nokta(o(q, p[i + 2]))}`)
      .join('') +
    `L${nokta(p.at(-1))}`
  )
}
// Gereksiz noktaları atar (Douglas-Peucker)
function sadele(p, e) {
  if (p.length < 3) return p
  const [a, b] = [p[0], p.at(-1)],
    u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  let en = 0,
    k = 0
  p.forEach((q, i) => {
    const d =
      u < 2
        ? Math.hypot(q[0] - a[0], q[1] - a[1])
        : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / u
    if (d > en) {
      en = d
      k = i
    }
  })
  return en > e ? [...sadele(p.slice(0, k + 1), e).slice(0, -1), ...sadele(p.slice(k), e)] : [a, b]
}

// --- Kıyı: güneybatıda liman, ortada uzun kumsal, kuzeydoğuda falezler ---
const KIYI = egri([
  [-40, 706],
  [60, 632],
  [140, 572],
  [230, 520],
  [330, 466],
  [450, 414],
  [600, 368],
  [760, 330],
  [900, 298],
  [1000, 272],
  [1060, 246],
  [1104, 212],
  [1168, 196],
  [1222, 164],
  [1340, 140]
])
const boy = [0]
KIYI.forEach((p, i) => i && boy.push(boy[i - 1] + Math.hypot(p[0] - KIYI[i - 1][0], p[1] - KIYI[i - 1][1])))
// Kıyı boyunca s, karaya doğru n uzaklıktaki nokta ve yön
function yer(s, n = 0) {
  let i = boy.findIndex(b => b > s)
  if (i < 1) i = s <= 0 ? 1 : boy.length - 1
  const a = KIYI[i - 1],
    b = KIYI[i],
    t = (s - boy[i - 1]) / (boy[i] - boy[i - 1]),
    g = i > 4 ? KIYI[i - 5] : KIYI[0],
    h = KIYI[Math.min(i + 4, KIYI.length - 1)]
  const yon = Math.atan2(h[1] - g[1], h[0] - g[0])
  return { x: a[0] + (b[0] - a[0]) * t + Math.sin(yon) * n, y: a[1] + (b[1] - a[1]) * t - Math.cos(yon) * n, yon }
}
const SON = boy.at(-1)
const serit = (n, a = 0, b = SON, adim = 26) => {
  const p = []
  for (let s = a; s <= b; s += adim) {
    const q = yer(s, n)
    p.push([q.x, q.y])
  }
  return p
}
const kiyiY = x => {
  const i = KIYI.findIndex(p => p[0] > x)
  const a = KIYI[i - 1],
    b = KIYI[i]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

// --- Beydağları: tepeler ve gürültüyle yükseklik, eşit yükseklik çizgileri ---
const ug = Array.from({ length: 400 }, () => rast())
const gur = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    a = f * f * (3 - 2 * f),
    b = g * g * (3 - 2 * g),
    r = (p, q) => ug[(((p * 19 + q * 73) % 400) + 400) % 400]
  return (r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b
}
const TEPE = [
  [30, 110, 1.05, 150],
  [170, 30, 0.8, 130],
  [112, 318, 0.92, 104],
  [-36, 452, 0.9, 130],
  [318, -46, 0.62, 130],
  [232, 172, 0.42, 90]
]
const yukseklik = (x, y) =>
  TEPE.reduce((t, [a, b, g, r]) => t + g * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)), 0) *
  (1 + 0.34 * (gur(x / 46, y / 46) - 0.5) + 0.2 * (gur(x / 19, y / 19) - 0.5)) *
  Math.min(1, Math.max(0, (kiyiY(Math.max(-39, x)) - y) / 90))
function essiz(esik) {
  const A = 9,
    parca = []
  for (let x = -18; x < 560; x += A)
    for (let y = -18; y < 660; y += A) {
      const v = [yukseklik(x, y), yukseklik(x + A, y), yukseklik(x + A, y + A), yukseklik(x, y + A)],
        k = [
          [x, y],
          [x + A, y],
          [x + A, y + A],
          [x, y + A]
        ],
        c = []
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        if (v[i] > esik !== v[j] > esik) {
          const t = (esik - v[i]) / (v[j] - v[i])
          c.push([k[i][0] + (k[j][0] - k[i][0]) * t, k[i][1] + (k[j][1] - k[i][1]) * t])
        }
      }
      for (let i = 0; i + 1 < c.length; i += 2) parca.push([c[i], c[i + 1]])
    }
  // Parçaları uç uca ekle
  const an = p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`,
    uc = new Map()
  parca.forEach((p, i) =>
    p.forEach(q => {
      const a = an(q)
      uc.set(a, [...(uc.get(a) || []), i])
    })
  )
  const gitti = new Set(),
    zincir = []
  for (let i = 0; i < parca.length; i++) {
    if (gitti.has(i)) continue
    gitti.add(i)
    let z = [...parca[i]]
    for (const bas of [false, true]) {
      if (bas) z.reverse()
      for (;;) {
        const s = (uc.get(an(z.at(-1))) || []).find(j => !gitti.has(j))
        if (s === undefined) break
        gitti.add(s)
        const [a, b] = parca[s]
        z.push(an(a) === an(z.at(-1)) ? b : a)
      }
    }
    if (z.length > 9) zincir.push(z)
  }
  return zincir
}
const dag = [],
  dagKalin = []
for (let k = 0; k < 11; k++)
  for (const z of essiz(0.14 + k * 0.1)) {
    const kapali = Math.hypot(z[0][0] - z.at(-1)[0], z[0][1] - z.at(-1)[1]) < 12,
      s = sadele(z, 1.1)
    ;(k % 4 === 3 ? dagKalin : dag).push(yol(s, kapali && s.length > 3))
  }

// --- Akarsu ---
const CAY = egri(
  [
    [470, -30],
    [452, 50],
    [478, 120],
    [456, 196],
    [480, 270],
    [470, 330],
    [488, 372],
    [496, kiyiY(496) + 14]
  ],
  8
)
const cayUzak = (x, y) => Math.min(...CAY.map(p => Math.hypot(p[0] - x, p[1] - y)))

// --- Yapılar: kıyıya paralel sıralar ---
const EV = { s: boy[KIYI.findIndex(p => p[0] > 596)], n: 62 },
  ev = yer(EV.s, EV.n)
const yapi = [],
  isikli = [],
  agac = []
for (const n of [46, 74, 102, 152, 180, 208, 252, 280, 308, 350, 378])
  for (let s = 250; s < SON - 30;) {
    const eski = s > boy[KIYI.findIndex(p => p[0] > 1090)],
      w = eski ? rast(9, 15) : rast(14, 27),
      h = eski ? rast(8, 12) : rast(13, 19),
      q = yer(s + w / 2, n + rast(-2, 2))
    s += w + (eski ? 5 : rast(7, 11))
    if (q.x > W + 20 || q.y < -20 || rast() < 0.13 || cayUzak(q.x, q.y) < 26 || Math.hypot(q.x - ev.x, q.y - ev.y) < 40)
      continue
    if (q.x < 432 && q.y < 336) continue // sayfa başlığının durduğu yer boş kalır
    if (((s / 97) | 0) % 7 === 3 && n > 60 && n < 110) {
      agac.push([q.x, q.y, rast(4, 7)], [q.x + 9, q.y + rast(-8, 8), rast(3, 6)])
      continue
    }
    const c = Math.cos(q.yon),
      t = Math.sin(q.yon),
      k = (a, b) => [q.x + a * c - b * t, q.y + a * t + b * c]
    const d = `M${nokta(k(-w / 2, -h / 2))}L${nokta(k(w / 2, -h / 2))}L${nokta(k(w / 2, h / 2))}L${nokta(k(-w / 2, h / 2))}Z`
    ;(rast() < 0.34 ? isikli : yapi).push(d)
  }
for (let s = 300; s < SON - 260; s += 17) {
  const q = yer(s, 18)
  if (cayUzak(q.x, q.y) > 18) agac.push([q.x, q.y, 2.6])
}

// --- Yollar ---
const ara = []
for (let s = 330; s < SON - 60; s += rast(82, 104)) {
  const a = yer(s, 30),
    b = yer(s, 410)
  if (cayUzak((a.x + b.x) / 2, (a.y + b.y) / 2) > 40) ara.push(`M${nokta([a.x, a.y])}L${nokta([b.x, b.y])}`)
}
const cadde = [yol(serit(128, 270)), yol(serit(230, 330)), yol(serit(330, 420))]

// --- Deniz ---
const kara = `M-40 -40L${KIYI.filter((_, i) => i % 3 === 0 || i === KIYI.length - 1)
  .map(nokta)
  .join('L')}L${W + 60} -40Z`
const derin = [26, 58, 100, 154, 222, 306].map((n, i) =>
  yol(serit(-n, 0, SON, 40).map(([x, y]) => [x + (gur(x / 60, i) - 0.5) * 14, y + (gur(y / 60, i + 9) - 0.5) * 14]))
)
const dalga = Array.from({ length: 34 }, () => {
  const x = rast(260, W - 20),
    y = rast(kiyiY(x) + 60, H - 20)
  return y > H - 10 ? '' : `M${y1(x)} ${y1(y)}q5 -5 10 0t10 0`
}).join('')
const rota = yol(
  egri(
    [
      [300, 604],
      [470, 510],
      [640, 452],
      [820, 412],
      [1010, 372],
      [1150, 300],
      [1240, 270],
      [1200, 380],
      [980, 500],
      [760, 548],
      [560, 556],
      [400, 616],
      [300, 604]
    ],
    4
  )
)

const m = `<!-- scripts/harita-uret.mjs üretir, elle değiştirme -->
<svg class="harita" id="harita" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Konyaaltı sahilinde evin yerini gösteren çizim" data-en-aria-label="Drawing that shows the house on Konyaaltı beach">
<rect class="h-deniz" x="-40" y="-40" width="${W + 80}" height="${H + 80}"/>
<path class="h-derin" d="${derin.join('')}"/><path class="h-dalga" d="${dalga}"/>
<path class="h-kara" d="${kara}"/>
<path class="h-kum" id="h-sahil" d="${yol(serit(4, 180, SON - 230, 30))}"/>
<path class="h-esyu" d="${dag.join('')}"/><path class="h-esyu kalin" d="${dagKalin.join('')}"/>
<path class="h-cay" id="h-cay" d="${yol(CAY.filter((_, i) => i % 3 === 0))}"/>
<path class="h-ara" d="${ara.join('')}"/><path class="h-cadde" d="${cadde.join('')}"/>
<path class="h-yapi" d="${yapi.join('')}"/><path class="h-yapi isikli" d="${isikli.join('')}"/>
<path class="h-bulvar" id="h-bulvar" d="${yol(serit(29, 236))}"/>
<path class="h-agac" d="${agac.map(([x, y, r]) => `M${y1(x - r)} ${y1(y)}a${y1(r)} ${y1(r)} 0 1 0 ${y1(2 * r)} 0a${y1(r)} ${y1(r)} 0 1 0 ${y1(-2 * r)} 0`).join('')}"/>
<path class="h-liman" d="M118 590L186 640L250 604M150 566L196 598"/>
<path id="h-rota" class="h-rota" d="${rota}"/>
<text class="h-ad deniz" x="404" y="586" data-en="Gulf of Antalya">Antalya Körfezi</text>
<text class="h-ad az" x="1158" y="112">Kaleiçi</text>
<text class="h-ad az" x="196" y="566" data-en="Harbour">Liman</text>
<text class="h-ad az" dy="23"><textPath href="#h-sahil" startOffset="50%" data-en="Konyaaltı Beach">Konyaaltı Sahili</textPath></text>
<g id="h-kayik" class="h-kayik"><path d="M-9 3h18l-4 6h-10zM0 2v-19l10 17zM-2 1v-13l-7 13z"/></g>
<g class="h-ev" transform="translate(${y1(ev.x)} ${y1(ev.y)})"><circle class="h-halka" r="26"/><g class="h-igne"><path class="h-kemer" d="M0 0L-8 -14H-21V-46a21 21 0 0 1 42 0V-14H8Z"/><path class="h-evcik" d="M-11 -41L0 -49L11 -41M-8 -42V-26H8V-42M-2.500 -26V-33a2.500 2.500 0 0 1 5 0V-26"/></g></g>
</svg>
`
writeFileSync('src/parca/harita.html', m)
console.log(
  'harita',
  (m.length / 1024).toFixed(1),
  'KB, yapı',
  yapi.length + isikli.length,
  'eşyükselti',
  dag.length + dagKalin.length
)
