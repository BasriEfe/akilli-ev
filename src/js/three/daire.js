// Daire: duvarlar, kemerler, zeminler, mobilyalar, cihazlar ve oda ışıkları
import {
  modelYukle,
  THREE,
  MALZEME,
  grupKoy,
  hareketliGrup,
  kutuKoy,
  silindirKoy,
  kureKoy,
  halkaKoy,
  tornaKoy,
  kalipKoy,
  duzlemKoy,
  boruKoy,
  parcaKoy,
  model,
  birlestir,
  ISIKLAR,
  tuval,
  isikliMalzeme,
  yaklas,
  mobil,
  kemerSekli,
  nefes,
  araVer
} from './lib3.js'
import { YAPI } from './esyalar.js'
import { hali, ayrinti } from './ayrinti.js'
import { ESYALAR, CIHAZ, ODALAR } from '../core/devices.js'
import { durum, genel } from '../core/store.js'
const MODELLER = [
  'ClassicNightstand_01',
  'Ottoman_01',
  'bar_chair_round_01',
  'brass_vase_01',
  'brass_vase_03',
  'carrot_cake',
  'carved_wooden_elephant',
  'ceramic_vase_01',
  'ceramic_vase_02',
  'ceramic_vase_03',
  'croissant',
  'dining_chair_02',
  'food_apple_01',
  'food_avocado_01',
  'horse_head',
  'lemon',
  'marble_bust_01',
  'mid_century_lounge_chair',
  'modern_arm_chair_01',
  'modern_ceiling_lamp_01',
  'modern_coffee_table_02',
  'modern_wooden_cabinet',
  'ornate_mirror_01',
  'outdoor_table_chair_set_01',
  'planter_box_01',
  'potted_plant_01',
  'potted_plant_02',
  'potted_plant_04',
  'rubber_duck_toy',
  'side_table_01',
  'tea_set_01',
  'throw_pillows_01',
  'wicker_basket_01',
  'wooden_bowl_01'
]
const P = Math.PI,
  SAG = P / 2,
  SOL = -P / 2,
  YUK = 3
// Duvar: yerden başlayan kemerli geçişler ve denizlikli kemerli pencereler
function duvar(u, x0, z0, x1, z1, mat, { t = 0.16, gecis = [], pencere = [], cerceve = true } = {}) {
  const W = Math.hypot(x1 - x0, z1 - z0),
    a = Math.atan2(-(z1 - z0), x1 - x0),
    g = grupKoy(u, [x0, 0, z0], a),
    s = new THREE.Shape()
  s.moveTo(0, 0)
  for (const [p, w, h] of [...gecis].sort((a, b) => a[0] - b[0])) {
    const r = w / 2
    s.lineTo(p - r, 0)
    s.lineTo(p - r, h - r)
    s.absarc(p, h - r, r, P, 0, true)
    s.lineTo(p + r, 0)
  }
  s.lineTo(W, 0)
  s.lineTo(W, YUK)
  s.lineTo(0, YUK)
  s.closePath()
  for (const [p, w, h, y] of pencere) {
    const r = w / 2,
      k = new THREE.Path()
    k.moveTo(p - r, y)
    k.lineTo(p - r, h - r)
    k.absarc(p, h - r, r, P, 0, true)
    k.lineTo(p + r, y)
    k.closePath()
    s.holes.push(k)
  }
  kalipKoy(g, s, t, mat, [0, 0, -t / 2], { cs: 28 })
  const yol = (p, w, h, y) => {
    const r = w / 2,
      n = [[p - r, y, 0]]
    for (let i = 0; i <= 20; i++) {
      const q = P - (i / 20) * P
      n.push([p + Math.cos(q) * r, h - r + Math.sin(q) * r, 0])
    }
    n.push([p + r, y, 0])
    return n
  }
  for (const [p, w, h] of gecis)
    if (cerceve)
      for (const z of [-1, 1])
        boruKoy(
          g,
          yol(p, w, h, 0).map(n => [n[0], n[1], z * (t / 2 + 0.004)]),
          0.016,
          MALZEME.pirinc,
          { seg: 60, s2: 6 }
        )
  for (const [p, w, h, y] of pencere) {
    const r = w / 2,
      c = new THREE.Shape()
    c.moveTo(p - r, y)
    c.lineTo(p - r, h - r)
    c.absarc(p, h - r, r, P, 0, true)
    c.lineTo(p + r, y)
    c.closePath()
    parcaKoy(g, new THREE.ShapeGeometry(c, 28), MALZEME.cam, [0, 0, 0], { golge: false })
    boruKoy(g, yol(p, w, h, y), 0.022, MALZEME.pirincKoyu, { seg: 60, s2: 6 })
    for (const q of [-0.17, 0.17])
      kutuKoy(g, 0.026, h - y - r * 0.07, 0.03, MALZEME.pirincKoyu, [p + q * w, (h + y) / 2 - r * 0.03, 0])
    kutuKoy(g, w, 0.026, 0.03, MALZEME.pirincKoyu, [p, h - r, 0])
    kutuKoy(g, w + 0.2, 0.05, t + 0.14, MALZEME.mermerMat, [p, y - 0.025, 0], { r: 0.01 })
  }
  if (t < 0.2) {
    let b = 0
    for (const [p, w] of [...gecis, [W + 99, 198]].sort((a, b) => a[0] - b[0])) {
      const e = Math.min(W, p - w / 2)
      if (e - b > 0.05)
        for (const z of [-1, 1])
          kutuKoy(g, e - b, 0.12, 0.018, MALZEME.mermerMat, [(e + b) / 2, 0.06, z * (t / 2 + 0.008)])
      b = p + w / 2
    }
  }
  return g
}
// Yivli Roma sütunu (iç mekân)
function sutun(u, x, z, r = 0.16, h = YUK) {
  const s = new THREE.Shape(),
    n = 18
  for (let i = 0; i <= n * 6; i++) {
    const a = (i / (n * 6)) * 2 * P,
      q = r * (1 - 0.08 * Math.abs(Math.sin((a * n) / 2)))
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q)
  }
  const g = grupKoy(u, [x, 0, z])
  kalipKoy(g, s, h - 0.5, MALZEME.mermerMat, [0, h - 0.28, 0], { don: [P / 2, 0, 0] })
  kutuKoy(g, r * 2.9, 0.08, r * 2.9, MALZEME.mermerMat, [0, 0.04, 0])
  halkaKoy(g, r * 1.12, 0.045, MALZEME.mermerMat, [0, 0.12, 0], { don: [P / 2, 0, 0] })
  halkaKoy(g, r * 0.98, 0.02, MALZEME.pirinc, [0, 0.2, 0], { don: [P / 2, 0, 0] })
  tornaKoy(
    g,
    [
      [0, 0],
      [r, 0],
      [r * 1.1, 0.05],
      [r * 1.35, 0.16],
      [0, 0.16]
    ],
    MALZEME.mermerMat,
    [0, h - 0.28, 0]
  )
  kutuKoy(g, r * 2.9, 0.1, r * 2.9, MALZEME.mermerMat, [0, h - 0.05, 0])
  return g
}
// Çerçeveli tablo
const tablo = (u, yer, don, w, h, ciz) => {
  const g = grupKoy(u, yer, don)
  kutuKoy(g, w + 0.07, h + 0.07, 0.03, MALZEME.pirincKoyu, [0, 0, 0.015])
  kutuKoy(g, w + 0.02, h + 0.02, 0.01, MALZEME.beyazMat, [0, 0, 0.028])
  duzlemKoy(
    g,
    w * 0.8,
    h * 0.8,
    new THREE.MeshStandardMaterial({ map: tuval(384, Math.round((384 * h) / w), ciz), roughness: 0.8 }),
    [0, 0, 0.034],
    { uv: 1 }
  )
}
// Kemer desenli resim
const kemerResim = (z, r) => (c, w, h) => {
  c.fillStyle = z
  c.fillRect(0, 0, w, h)
  r.forEach((k, i) => {
    const q = w * (0.42 - i * 0.085)
    c.fillStyle = k
    c.beginPath()
    c.arc(w / 2, h * 0.5, q, P, 0)
    c.lineTo(w / 2 + q, h * 0.92)
    c.lineTo(w / 2 - q, h * 0.92)
    c.fill()
  })
}

export class Daire {
  constructor(sahne) {
    this.kok = grupKoy(sahne)
    this.kok.visible = false
    this.cihaz = {}
    this.vurucu = []
    this.hazirOda = new Set()
    this.golgeKirli = true
    this.isik = Object.fromEntries(
      ISIKLAR.map(i => {
        const l = new THREE.PointLight('#ffd9a8', 0, 0, 2)
        sahne.add(l)
        return [i, l]
      })
    )
    for (const o in ODALAR) {
      const k = ODALAR[o].kutu
      this.isik[o].position.set((k[0] + k[1]) / 2, o === 'balkon' ? 2.2 : 2.35, (k[2] + k[3]) / 2)
    }
    this.isik.salon.position.set(-8.4, 2.3, -2.2)
    this.isik.tv.position.set(-11, 1.6, -2.2)
    this.isik.somine.position.set(-11.2, 0.6, -2.2)
    this.isik.basucu.position.set(0.6, 1.15, -5.8)
    this.isik.gecelamba.position.set(0.6, 0.9, 5.5)
    this.isik.masalamba.position.set(-4.85, 1.1, 4.85)
    this.isik.makyaj.position.set(7.1, 1.2, -0.25)
    this.isik.lobi.position.set(8.95, 2.35, 2.35)
  }
  async mimari() {
    const u = (this.mim = grupKoy(this.kok)),
      zem = (x0, x1, z0, z1, m) =>
        kutuKoy(u, x1 - x0, 0.04, z1 - z0, m, [(x0 + x1) / 2, -0.02, (z0 + z1) / 2], { golge: false })
    zem(-12, -4, -5.5, 1, MALZEME.mermer)
    zem(-4, 0, -5.5, 1, MALZEME.mermer)
    zem(-12, 8, 1, 3, MALZEME.mermer)
    zem(0, 8, -8, 1, MALZEME.parke)
    zem(0, 8, 3, 8, MALZEME.parke)
    zem(-12, -4, 3, 8, MALZEME.parke)
    zem(8, 12, -8, -1.5, MALZEME.lacivertMermer)
    zem(-4, 0, 3, 8, MALZEME.mermerMat)
    zem(-12, 0, -8, -5.5, MALZEME.traverten)
    zem(8, 12, -1.5, 4.4, MALZEME.mermer)
    zem(8, 12, 4.4, 8, MALZEME.mermerMat)
    // Koridorda lacivert mermer bordür ve madalyon
    for (const z of [1.28, 2.72]) kutuKoy(u, 19.6, 0.004, 0.1, MALZEME.lacivertMermer, [-2, 0.002, z], { golge: false })
    for (const x of [-10, -6, -2, 2, 6]) {
      const q = kutuKoy(u, 0.5, 0.004, 0.5, MALZEME.lacivertMermer, [x, 0.003, 2], { golge: false, don: [0, P / 4, 0] })
    }
    for (const [w, x, z, d] of [
      [7.4, -8, -2.25, 0],
      [5.9, -8, -2.25, 1]
    ])
      for (const s of [-1, 1])
        d
          ? kutuKoy(u, 0.06, 0.004, 5.9, MALZEME.pirinc, [x + s * 3.7, 0.002, z], { golge: false })
          : kutuKoy(u, 7.4, 0.004, 0.06, MALZEME.pirinc, [x, 0.002, z + s * 2.95], { golge: false })
    const si = MALZEME.siva,
      tr = MALZEME.traverten,
      pn = p => [p, 3.1, 2.75, 0.32]
    await araVer()
    // Dış duvarlar
    duvar(u, -12, 8, -4, 8, tr, { t: 0.3, pencere: [pn(2), pn(6)] })
    duvar(u, -4, 8, 0, 8, tr, { t: 0.3, pencere: [[2, 1.5, 2.6, 1.3]] })
    duvar(u, 0, 8, 8, 8, tr, { t: 0.3, pencere: [pn(2), pn(6)] })
    duvar(u, 8, 8, 12, 8, tr, { t: 0.3 })
    await araVer()
    duvar(u, 0, -8, 8, -8, tr, { t: 0.3, pencere: [pn(2), pn(6)] })
    duvar(u, 8, -8, 12, -8, tr, { t: 0.3, pencere: [pn(2)] })
    duvar(u, 12, -8, 12, -1.5, tr, { t: 0.3, pencere: [[2, 2.6, 2.7, 0.9]] })
    duvar(u, 12, -1.5, 12, 8, tr, { t: 0.3 })
    duvar(u, -12, -5.5, -12, 8, tr, { t: 0.3 })
    await araVer()
    duvar(u, -12, -5.5, -4, -5.5, tr, {
      gecis: [
        [2, 3.1, 2.75],
        [6, 3.1, 2.75]
      ],
      cerceve: true
    })
    duvar(u, -4, -5.5, 0, -5.5, tr, { pencere: [[2, 2.4, 2.7, 1]] })
    // Salon-balkon arası cam kapılar (bir kanat açık)
    for (const [x, w] of [
      [-10.75, 1.5],
      [-9.2, 1.45],
      [-6.75, 1.5]
    ]) {
      kutuKoy(u, w, 2.2, 0.012, MALZEME.cam, [x, 1.1, -5.5])
      for (const s of [-1, 1]) kutuKoy(u, 0.03, 2.2, 0.04, MALZEME.pirincKoyu, [x + (s * w) / 2, 1.1, -5.5])
    }
    await araVer()
    // İç duvarlar
    duvar(u, -12, 1, -4, 1, si, {
      gecis: [
        [2, 2.5, 2.7],
        [6, 2.5, 2.7]
      ]
    })
    duvar(u, -4, 1, 0, 1, si, { gecis: [[1.7, 1.7, 2.6]] })
    duvar(u, 0, 1, 8, 1, si, { gecis: [[4, 1.15, 2.4]] })
    duvar(u, -4, -5.5, -4, 1, si, { gecis: [[3.3, 2.4, 2.65]] })
    await araVer()
    duvar(u, 0, -8, 0, 1, MALZEME.sivaKahve)
    duvar(u, 8, -8, 8, 1, si, { gecis: [[1.7, 1, 2.35]] })
    duvar(u, 8, -1.5, 12, -1.5, MALZEME.traverten)
    duvar(u, 8, 1, 8, 3, si)
    duvar(u, 8, 3, 8, 8, si)
    await araVer()
    duvar(u, -12, 3, -4, 3, si, { gecis: [[6, 1.5, 2.5]] })
    duvar(u, -4, 3, 0, 3, si, { gecis: [[2, 1, 2.35]] })
    duvar(u, 0, 3, 8, 3, si, { gecis: [[4, 1.15, 2.4]] })
    duvar(u, -4, 3, -4, 8, MALZEME.sivaKoyu)
    duvar(u, 0, 3, 0, 8, MALZEME.sivaAcik)
    await araVer()
    // Kat holü: iki asansör kabini, merdiven ve giriş kapısının önü
    {
      this.katHolu(u)
      kutuKoy(u, 0.5, 0.02, 3.7, MALZEME.lacivertMermer, [9.72, 0.003, 2.35], { golge: false })
      hali(u, 8.95, 2, 1.1, 1.5, 'krem')
      kutuKoy(u, 0.42, 0.06, 1.5, MALZEME.ceviz, [8.42, 0.45, -0.4], { r: 0.02 })
      for (const z of [-0.98, 0.18]) kutuKoy(u, 0.34, 0.42, 0.05, MALZEME.pirinc, [8.42, 0.22, z])
      kutuKoy(u, 3.7, 2.96, 0.14, si, [9.95, 1.48, 4.5])
      kutuKoy(u, 2.35, 1, 0.06, MALZEME.cam, [10, 1.9, 6.16])
      kutuKoy(u, 2.45, 0.045, 0.05, MALZEME.pirinc, [10, 2.42, 6.16], { r: 0.015 })
      for (let i = 0; i < 9; i++) {
        kutuKoy(u, 0.29, 0.05, 1.42, MALZEME.mermer, [8.82 + i * 0.27, 0.165 * (i + 1) - 0.025, 5.38], { r: 0.012 })
        kutuKoy(u, 0.27, 0.165 * (i + 1) - 0.05, 1.38, MALZEME.traverten, [
          8.84 + i * 0.27,
          (0.165 * (i + 1) - 0.05) / 2,
          5.38
        ])
        kutuKoy(u, 0.29, 0.05, 1.42, MALZEME.mermer, [10.98 - i * 0.27, 1.5 + 0.165 * (i + 1) - 0.025, 6.98], {
          r: 0.012
        })
        kutuKoy(u, 0.27, 0.12, 1.38, MALZEME.traverten, [10.98 - i * 0.27, 1.5 + 0.165 * (i + 1) - 0.11, 6.98])
      }
      kutuKoy(u, 0.72, 0.1, 3.1, MALZEME.mermer, [11.5, 1.46, 6.17])
      for (let i = 0; i < 9; i++)
        kutuKoy(u, 0.2, 0.012, 0.03, MALZEME.pirinc, [8.82 + i * 0.27, 0.165 * (i + 1) + 0.004, 4.86], { golge: false })
    }
    await araVer()
    // Balkon arkadı, korkuluk
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Shape()
      s.moveTo(-2, 0)
      s.lineTo(-1.62, 0)
      s.lineTo(-1.62, 1.1)
      s.absarc(0, 1.1, 1.62, P, 0, true)
      s.lineTo(1.62, 0)
      s.lineTo(2, 0)
      s.lineTo(2, 3)
      s.lineTo(-2, 3)
      s.closePath()
      kalipKoy(u, s, 0.3, tr, [-10 + i * 4, 0, -8.15], { cs: 28 })
      kutuKoy(u, 3.2, 0.95, 0.014, MALZEME.cam, [-10 + i * 4, 0.5, -8])
      kutuKoy(u, 3.24, 0.04, 0.06, MALZEME.pirinc, [-10 + i * 4, 1, -8], { r: 0.015 })
    }
    await araVer()
    duvar(u, -12, -8, -12, -5.5, tr, { t: 0.3, pencere: [[1.25, 1.5, 2.5, 1]] })
    for (const [x, z] of [
      [-8, 0.72],
      [-4.35, 0.72],
      [-11.6, 0.72],
      [-8, -5.2]
    ])
      sutun(u, x, z)
    await araVer()
    // Batı ucunda niş
    const n = grupKoy(u, [-11.84, 0, 2], SAG),
      ns = new THREE.Shape()
    ns.moveTo(-0.55, 0.0)
    ns.lineTo(-0.55, 1.9)
    ns.absarc(0, 1.9, 0.55, P, 0, true)
    ns.lineTo(0.55, 0)
    ns.closePath()
    kalipKoy(n, ns, 0.02, MALZEME.sivaKoyu, [0, 0, 0], { cs: 28 })
    const nl = isikliMalzeme('#ffd29a', 1.4)
    boruKoy(
      n,
      [
        [-0.55, 0, 0.03],
        [-0.55, 1.9, 0.03],
        [-0.39, 2.29, 0.03],
        [0, 2.45, 0.03],
        [0.39, 2.29, 0.03],
        [0.55, 1.9, 0.03],
        [0.55, 0, 0.03]
      ],
      0.012,
      nl,
      { seg: 80, s2: 6 }
    )
    birlestir(u)
    // Tavan yalnızca içeriden görünür (yüzü aşağı bakar)
    const t = (this.tavan = grupKoy(this.kok))
    for (const o in ODALAR) {
      const [a, b, c, d] = ODALAR[o].kutu
      parcaKoy(t, new THREE.PlaneGeometry(b - a, d - c), MALZEME.siva, [(a + b) / 2, YUK - 0.002, (c + d) / 2], {
        don: [P / 2, 0, 0],
        golge: false
      })
      if (o !== 'balkon') {
        const q = 0.34,
          l = isikliMalzeme('#ffdfb4', 0.55)
        this.gizli ??= {}
        this.gizli[o] = l
        for (const s of [-1, 1]) {
          kutuKoy(
            t,
            b - a - 0.4,
            0.06,
            0.05,
            MALZEME.beyazMat,
            [(a + b) / 2, YUK - 0.05, (c + d) / 2 + s * ((d - c) / 2 - q)],
            {
              golge: false
            }
          )
          kutuKoy(
            t,
            0.05,
            0.06,
            d - c - 0.4,
            MALZEME.beyazMat,
            [(a + b) / 2 + s * ((b - a) / 2 - q), YUK - 0.05, (c + d) / 2],
            {
              golge: false
            }
          )
          kutuKoy(
            t,
            b - a - 0.7,
            0.012,
            0.02,
            l,
            [(a + b) / 2, YUK - 0.035, (c + d) / 2 + s * ((d - c) / 2 - q + 0.06)],
            {
              golge: false
            }
          )
        }
      }
    }
    parcaKoy(t, new THREE.PlaneGeometry(4, 9.5), MALZEME.siva, [10, YUK - 0.002, 3.25], {
      don: [P / 2, 0, 0],
      golge: false
    })
    birlestir(t)
    // Birinci şahısta güneşi kesen görünmez çatı
    this.cati = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.1, 13.5),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    )
    this.cati.position.set(0, 3.12, 1.25)
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 2.5), this.cati.material)
    c2.position.set(6, 0, -8)
    this.cati.add(c2)
    this.cati.traverse(m => {
      m.castShadow = true
    })
    this.cati.visible = false
    this.kok.add(this.cati)
  }
  mobilya = {
    salon: u => {
      hali(u, -9.7, -2.2, 4.4, 4, 'krem')
      kutuKoy(u, 0.3, 0.05, 2.6, MALZEME.mermerMat, [-11.72, 0.92, -2.2], { r: 0.01 })
      kutuKoy(u, 0.03, 3, 3.6, MALZEME.lacivertMermer, [-11.838, 1.5, -2.2])
      for (const z of [-4.02, -0.38]) kutuKoy(u, 0.07, 3, 0.05, MALZEME.pirinc, [-11.82, 1.5, z])

      // Modüler bukle koltuk ve oval ceviz yemek masası (bizim tasarım)
      const k = grupKoy(u, [-8.1, 0, -2.2], SOL)
      kutuKoy(k, 2.7, 0.12, 0.98, MALZEME.ceviz, [0, 0.12, 0], { r: 0.02 })
      for (const x of [-0.66, 0.66]) {
        kutuKoy(k, 1.3, 0.24, 0.8, MALZEME.bukle, [x, 0.31, 0.08], { r: 0.09, seg: 5 })
        kutuKoy(k, 1.28, 0.46, 0.24, MALZEME.bukle, [x, 0.6, -0.36], { r: 0.1, seg: 5, don: [-0.12, 0, 0] })
      }
      for (const x of [-1.42, 1.42]) kutuKoy(k, 0.24, 0.42, 0.98, MALZEME.bukle, [x, 0.39, 0], { r: 0.1, seg: 5 })
      const ms = new THREE.Shape()
      ms.absellipse(0, 0, 0.62, 1.2, 0, 2 * P)
      kalipKoy(u, ms, 0.035, MALZEME.ceviz, [-5.75, 0.76, -2.2], { don: [-P / 2, 0, 0], pah: 0.008, cs: 48 })
      for (const z of [-2.75, -1.65]) {
        silindirKoy(u, 0.05, 0.05, 0.7, MALZEME.pirinc, [-5.75, 0.39, z])
        silindirKoy(u, 0.26, 0.28, 0.03, MALZEME.pirinc, [-5.75, 0.015, z], { seg: 40 })
      }
      return [
        model(u, 'modern_coffee_table_02', [-9.95, 0, -2.2]),
        model(u, 'modern_arm_chair_01', [-10, 0, -4.5], 0.15),
        model(u, 'modern_arm_chair_01', [-9.8, 0, 0.02], P - 0.15),
        model(u, 'side_table_01', [-8.1, 0, -0.35], SOL),
        model(u, 'side_table_01', [-8.1, 0, -4.1], SOL),
        model(u, 'ceramic_vase_01', [-8.1, 0.55, -4.1]),
        ...[
          [-6.65, -2.8, SAG],
          [-6.65, -1.6, SAG],
          [-4.85, -2.8, SOL],
          [-4.85, -1.6, SOL]
        ].map(([x, z, d]) => model(u, 'dining_chair_02', [x, 0, z], d)),
        kutuKoy(u, 0.5, 0.005, 1.62, MALZEME.keten, [-5.75, 0.8055, -2.2], { golge: false }),
        ...[-0.19, 0.19].map(x =>
          kutuKoy(u, 0.018, 0.006, 1.62, MALZEME.lacivert, [-5.75 + x, 0.8055, -2.2], { golge: false })
        ),
        model(u, 'tea_set_01', [-5.75, 0.808, -2.2], SAG, 0.9),
        model(u, 'modern_ceiling_lamp_01', [-5.75, 2.05, -2.2]),
        model(u, 'potted_plant_01', [-4.75, 0, 0.3], 1, 1.2),
        model(u, 'ceramic_vase_02', [-11.7, 0.945, -3.25]),
        model(u, 'ceramic_vase_03', [-11.7, 0.945, -1.15]),
        model(u, 'potted_plant_02', [-11.3, 0, 0.15], 0, 1.1)
      ]
    },
    mutfak: u => {
      const x = -0.39
      for (const [z, w] of [[-1.07, 3.88]]) {
        kutuKoy(u, 0.6, 0.78, w, MALZEME.ceviz, [x, 0.48, z])
        kutuKoy(u, 0.54, 0.1, w, MALZEME.siyah, [x + 0.02, 0.05, z])
      }
      kutuKoy(u, 0.66, 0.03, 4.5, MALZEME.mermer, [x, 0.9, -1.37], { r: 0.006 })
      kutuKoy(u, 0.02, 0.64, 4.5, MALZEME.lacivertMermer, [-0.09, 1.235, -1.37])
      for (let i = 0; i < 7; i++) {
        kutuKoy(u, 0.012, 0.72, 0.004, MALZEME.siyah, [-0.693, 0.5, -2.7 + i * 0.55])
        kutuKoy(u, 0.02, 0.012, 0.3, MALZEME.pirinc, [-0.705, 0.8, -2.72 + i * 0.55 + 0.27], { r: 0.005 })
      }
      kutuKoy(u, 0.34, 0.7, 1.1, MALZEME.ceviz, [-0.25, 1.9, 0.28], { r: 0.004 })
      kutuKoy(u, 0.3, 0.03, 1.06, isikliMalzeme('#ffe2b8', 1.1), [-0.26, 1.535, 0.28], { golge: false })
      kutuKoy(u, 0.96, 0.86, 2.1, MALZEME.lacivertMermer, [-2, 0.45, -1.75])
      kutuKoy(u, 1.12, 0.05, 2.3, MALZEME.mermer, [-2, 0.915, -1.75], { r: 0.012 })
      kutuKoy(u, 0.012, 0.03, 2.1, MALZEME.pirinc, [-2.486, 0.85, -1.75])
      return [
        ...[-2.45, -1.75, -1.05].map(z => model(u, 'bar_chair_round_01', [-2.78, 0, z], SAG)),
        model(u, 'croissant', [-1.8, 0.96, -1.2], 1),
        model(u, 'croissant', [-1.92, 0.96, -1.06], 2.4),
        kutuKoy(u, 0.36, 0.015, 0.22, MALZEME.ceviz, [-1.86, 0.948, -1.13], { r: 0.006 }),
        model(u, 'potted_plant_04', [-0.3, 0.92, 0.78]),
        model(u, 'ceramic_vase_03', [-0.28, 0.92, -1.85], 0, 0.8),
        model(u, 'brass_vase_01', [-3.6, 0, -5.05], 0, 1)
      ]
    },
    yatak: u => {
      hali(u, 2.6, -4.6, 3.8, 3.4, 'kemer')
      kutuKoy(u, 0.04, 2.9, 3.6, MALZEME.ceviz, [0.1, 1.5, -4.6])
      for (let i = 0; i < 13; i++) kutuKoy(u, 0.025, 2.9, 0.05, MALZEME.ceviz, [0.13, 1.5, -6.3 + i * 0.283])
      tablo(u, [1.25, 1.75, 0.9], P, 1.2, 0.8, kemerResim('#dccbb0', ['#a9713d', '#f0e4cd', '#1f3a5f', '#c99a64']))
      return [
        model(u, 'ClassicNightstand_01', [0.36, 0, -6], SAG),
        model(u, 'ClassicNightstand_01', [0.36, 0, -3.2], SAG),
        model(u, 'Ottoman_01', [2.9, 0, -4.6], SAG, 1.1),
        model(u, 'modern_wooden_cabinet', [1.35, 0, 0.62], P),
        model(u, 'mid_century_lounge_chair', [5.75, 0, -6.6], -0.6),
        model(u, 'side_table_01', [4.85, 0, -7.2]),
        model(u, 'ceramic_vase_02', [4.85, 0.55, -7.2]),
        model(u, 'potted_plant_02', [0.75, 0, -7.3], 0, 1.2),
        model(u, 'ceramic_vase_01', [2.2, 0.68, 0.68]),
        hali(u, 5.75, -6.4, 2.2, 2.2, 'gunes', 1),
        model(u, 'potted_plant_01', [7.3, 0, -7.3], 0, 1.05)
      ]
    },
    banyo1: u => {
      kutuKoy(u, 3.2, 0.42, 0.5, MALZEME.mermer, [10, 0.21, -7.55], { r: 0.01 })
      for (let i = 0; i < 3; i++)
        kutuKoy(u, 0.42, 0.06, 0.28, i % 2 ? MALZEME.havlu : MALZEME.keten, [9.3, 0.46 + i * 0.062, -7.55], {
          r: 0.028,
          seg: 4
        })
      hali(u, 10, -2.75, 1.4, 0.7, 'paspas')
      return [
        model(u, 'potted_plant_02', [11.3, 0, -6.6], 0, 1.1),
        model(u, 'brass_vase_01', [8.5, 0, -7.45], 0, 0.9),
        model(u, 'ceramic_vase_03', [10.6, 0.42, -7.55]),
        model(u, 'ceramic_vase_02', [10.82, 0.42, -7.5], 1, 0.8)
      ]
    },
    cocuk: u => {
      hali(u, 4.6, 5.9, 3, 3, 'gece', 1)
      const b = grupKoy(u, [1.15, 0, 6.95])
      kutuKoy(b, 2.05, 0.2, 1.02, MALZEME.beyaz, [0, 0.22, 0], { r: 0.03 })
      kutuKoy(b, 1.95, 0.2, 0.94, MALZEME.beyazMat, [0, 0.4, 0], { r: 0.08, seg: 4 })
      kutuKoy(b, 1.35, 0.1, 1, MALZEME.kadife, [0.28, 0.48, 0], { r: 0.045, seg: 4 })
      kutuKoy(b, 0.34, 0.14, 0.6, MALZEME.keten, [-0.75, 0.55, 0], { r: 0.065, seg: 5 })
      for (const z of [-0.5, 0.5]) for (const x of [-1, 1]) kutuKoy(b, 0.05, 1.75, 0.05, MALZEME.ceviz, [x, 0.875, z])
      for (const x of [-1, 1]) {
        for (const s of [-1, 1])
          kutuKoy(b, 0.05, 0.72, 0.05, MALZEME.ceviz, [x, 1.98, s * 0.25], { don: [s * -0.78, 0, 0] })
      }
      kutuKoy(b, 2.05, 0.05, 0.05, MALZEME.ceviz, [0, 2.23, 0])
      for (const z of [-0.5, 0.5]) kutuKoy(b, 2, 0.05, 0.05, MALZEME.ceviz, [0, 1.75, z])
      for (let i = 0; i < 9; i++)
        kureKoy(
          b,
          0.022,
          isikliMalzeme('#ffd9a0', 1.6),
          [-0.9 + i * 0.225, 1.71 - Math.sin((i / 8) * P) * 0.09, -0.5],
          {
            golge: false,
            seg: 8,
            seg2: 6
          }
        )
      for (let i = 0; i < 3; i++)
        kutuKoy(
          u,
          0.02,
          0.32,
          0.5,
          [MALZEME.karamel, MALZEME.beyaz, MALZEME.lacivert][i],
          [7.9, 1.45, 6.2 + i * 0.56],
          { r: 0.01 }
        )
      kutuKoy(u, 0.3, 0.9, 1.5, MALZEME.beyaz, [7.74, 0.45, 7.05], { r: 0.015 })
      for (let i = 0; i < 12; i++)
        kutuKoy(
          u,
          0.16,
          0.2 + (i % 4) * 0.03,
          0.03 + (i % 3) * 0.01,
          [MALZEME.karamel, MALZEME.lacivert, MALZEME.kan, MALZEME.yaprak, MALZEME.beyazMat][i % 5],
          [7.74, 1.01, 6.45 + i * 0.05]
        )
      tablo(u, [0.1, 1.75, 7], SAG, 0.6, 0.6, kemerResim('#f1e7d5', ['#b5472f', '#e2c08e', '#6f9a86', '#1f3a5f']))
      return [
        model(u, 'side_table_01', [0.42, 0, 5.45], SAG),
        model(u, 'potted_plant_04', [7.74, 0.9, 7.6], 0, 1.2),
        model(u, 'throw_pillows_01', [3.2, 0.02, 7.3], 2.6)
      ]
    },
    calisma: u => {
      hali(u, -8.7, 5.6, 3.6, 2.6, 'kemer')
      kutuKoy(u, 0.5, 0.69, 0.62, MALZEME.ceviz, [-4.4, 0.345, 7.4], { r: 0.008 })
      const c = grupKoy(u, [-5.55, 0, 5.6], SAG)
      silindirKoy(c, 0.03, 0.03, 0.4, MALZEME.krom, [0, 0.25, 0])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * P
        kutuKoy(c, 0.3, 0.025, 0.04, MALZEME.krom, [Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15], {
          don: [0, -a, 0],
          r: 0.01
        })
        kureKoy(c, 0.028, MALZEME.siyah, [Math.cos(a) * 0.3, 0.03, Math.sin(a) * 0.3], { seg: 10, seg2: 8 })
      }
      kutuKoy(c, 0.5, 0.09, 0.5, MALZEME.deri, [0, 0.48, 0], { r: 0.04, seg: 4 })
      kutuKoy(c, 0.48, 0.62, 0.08, MALZEME.deri, [0, 0.86, -0.25], { r: 0.036, seg: 4, don: [-0.12, 0, 0] })
      for (const x of [-0.27, 0.27]) kutuKoy(c, 0.05, 0.03, 0.34, MALZEME.ceviz, [x, 0.68, -0.02], { r: 0.012 })
      tablo(u, [-10.2, 1.65, 3.1], 0, 0.8, 1, kemerResim('#1a2c47', ['#c2965a', '#e9dcc3', '#7a3b1e', '#d9b98a']))
      tablo(u, [-9.1, 1.65, 3.1], 0, 0.8, 1, kemerResim('#e9dcc3', ['#1a2c47', '#a9713d', '#f3ead9', '#47618a']))
      return [
        model(u, 'mid_century_lounge_chair', [-9.3, 0, 6.2], 2.3),
        model(u, 'Ottoman_01', [-8.3, 0, 5.3], 0.7, 0.8),
        model(u, 'side_table_01', [-9.9, 0, 7.2]),
        model(u, 'ceramic_vase_01', [-9.9, 0.55, 7.2], 0, 0.8),
        model(u, 'potted_plant_01', [-11.1, 0, 7.45], 2, 1)
      ]
    },
    banyo2: u => {
      kutuKoy(u, 0.62, 0.04, 1.36, MALZEME.mermerMat, [-0.37, 0.88, 4.085], { r: 0.008 })
      for (let i = 0; i < 4; i++)
        kutuKoy(u, 0.28, 0.055, 0.38, i % 2 ? MALZEME.havlu : MALZEME.kadife, [-0.35, 0.93 + i * 0.057, 3.8], {
          r: 0.026,
          seg: 4
        })
      hali(u, -2, 6.4, 1.2, 0.6, 'paspas')
      return [
        model(u, 'potted_plant_04', [-0.35, 0.9, 4.5], 0, 1.2),
        model(u, 'wicker_basket_01', [-0.36, 0.9, 4.2], SAG, 0.7)
      ]
    },
    balkon: u => {
      hali(u, -6.2, -6.9, 2.6, 1.6, 'kilim')
      return [
        model(u, 'outdoor_table_chair_set_01', [-6.2, 0, -6.9], SAG),
        model(u, 'planter_box_01', [-8.4, 0, -7.6]),
        model(u, 'potted_plant_02', [-8.4, 0.25, -7.6], 0, 1),
        model(u, 'potted_plant_01', [-11.5, 0, -5.95], 0, 1),
        model(u, 'potted_plant_02', [-4.2, 0, -7.6], 2, 1.1),
        model(u, 'brass_vase_01', [-0.4, 0, -5.9]),
        model(u, 'ceramic_vase_01', [-6.2, 0.86, -6.9], 0, 0.6)
      ]
    },
    koridor: u => {
      hali(u, -1.2, 2, 11, 1.05, 'kosu')
      kutuKoy(u, 1.2, 0.04, 0.32, MALZEME.mermerMat, [-9, 0.82, 2.72], { r: 0.01 })
      for (const x of [-9.5, -8.5]) kutuKoy(u, 0.04, 0.8, 0.26, MALZEME.pirinc, [x, 0.4, 2.74])
      tablo(u, [-0.95, 1.65, 1.1], 0, 0.7, 0.9, kemerResim('#efe3cd', ['#8a5a3a', '#1a2c47', '#e2c08e', '#f7efe0']))
      return [
        silindirKoy(u, 0.17, 0.2, 0.95, MALZEME.traverten, [-11.4, 0.475, 2], { seg: 40 }),
        model(u, 'horse_head', [-11.4, 0.95, 2], SAG, 1.2),
        model(u, 'ornate_mirror_01', [-9, 1.15, 2.9], P, 1.25),
        model(u, 'brass_vase_03', [-9.4, 0.84, 2.72], 0, 1.4),
        model(u, 'ceramic_vase_02', [-8.65, 0.84, 2.72]),
        model(u, 'wicker_basket_01', [4.9, 0, 2.72], 0, 1),
        model(u, 'potted_plant_01', [11.25, 0, -0.7], 2.4, 1.05)
      ]
    }
  }
  async odaKur(o) {
    const u = grupKoy(this.kok)
    u.userData.oda = o
    for (const c of ESYALAR.filter(c => c.oda === o)) {
      const y = YAPI[c.yapi](c),
        g = grupKoy(u, c.yer, c.don)
      g.add(y.g)
      this.cihaz[c.id] = { c, g, ...y }
      if (y.askilar)
        y.askilar.forEach(a =>
          a.a.traverse(n => {
            n.userData.kiyafet = a.a.userData.kiyafet
          })
        )
      await araVer()
    }
    await nefes()
    await Promise.all(this.mobilya[o](u).filter(p => p?.then))
    await Promise.all(ESYALAR.filter(c => c.oda === o && this.cihaz[c.id].y).map(c => this.cihaz[c.id].y))
    await nefes()
    {
      const isin = new THREE.Raycaster()
      isin.far = 2.2
      u.updateMatrixWorld(true)
      ayrinti(o, u, (x, z) => {
        isin.set(new THREE.Vector3(x, 2.2, z), new THREE.Vector3(0, -1, 0))
        const v = isin.intersectObject(u, true).find(v => v.point.y < 1.4)
        return v && v.point.y > 0.1 ? v.point.y : 0
      })
    }
    // Temas gölgesi niteliğinde sabit parçaları birleştir; cihazlar kendi içinde birleşir
    for (const c of ESYALAR.filter(c => c.oda === o)) {
      await araVer()
      const d = this.cihaz[c.id]
      birlestir(d.g)
      d.g.userData.dyn = true
      d.g.updateWorldMatrix(true, true)
      const k = new THREE.Box3().setFromObject(d.g),
        b = k.getSize(new THREE.Vector3()),
        m = k.getCenter(new THREE.Vector3()),
        enaz = 0.22
      if (c.yapi === 'perde') b.set(b.x, b.y, 0.2)
      if (c.id === 'oyuncak') {
        m.set(c.yer[0], 0.25, c.yer[2])
        b.set(0.9, 0.6, 0.6)
      }
      if (c.yapi === 'robot') {
        b.y = 0.3
      }
      if (c.yapi === 'dus') b.x = 1.2
      const v = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(b.x, enaz), Math.max(b.y, enaz), Math.max(b.z, enaz)),
        gorunmez
      )
      v.position.copy(m)
      v.userData.cihaz = c.id
      v.userData.oda = o
      if (CIHAZ[c.id]) {
        this.kok.add(v)
        v.layers.set(1)
        this.vurucu.push(v)
      }
      d.kutu = k
      d.merkez = m
      d.boyut = b
    }
    await nefes()
    birlestir(u)
    this.odaKok ??= {}
    this.odaKok[o] = u
    this.hazirOda.add(o)
    this.golgeKirli = true
  }
  // Modeller önceden iner, odalar sonra kurulur
  async indir(ilerle) {
    const l = [...MODELLER]
    let n = 0
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (l.length) {
          await modelYukle(l.shift()).catch(() => {})
          ilerle?.(++n / MODELLER.length)
        }
      })
    )
  }
  // Sırayla kurar ki ana iş parçacığı uzun süre kilitlenmesin
  // Kat holü: iki asansör, çevresi lacivert mermer kaplı. Kabinlerin içi yalnızca kuş bakışında görünür
  katHolu(u) {
    const X0 = 10.1 // asansör cephesinin yeri
    // Kapı yüzeyi: fırçalanmış bronz, üstünde evin kemer motifi
    const kapi = tuval(512, 704, (c, w, h) => {
      c.fillStyle = '#a5804e'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 1400; i++) {
        const a = Math.sin(i * 91.7) * 43758.5,
          f = a - Math.floor(a),
          x = (i * 7919) % w
        c.fillStyle = f < 0.5 ? `rgba(60,38,14,${f * 0.22})` : `rgba(255,235,196,${(f - 0.5) * 0.24})`
        c.fillRect(x, 0, 1, h)
      }
      c.strokeStyle = '#5b3f1e'
      for (const [b, kalin] of [
        [34, 5],
        [54, 2.5]
      ]) {
        c.lineWidth = kalin
        c.beginPath()
        c.moveTo(b, h - b)
        c.lineTo(b, w / 2)
        c.arc(w / 2, w / 2, w / 2 - b, Math.PI, 0)
        c.lineTo(w - b, h - b)
        c.closePath()
        c.stroke()
      }
      c.fillStyle = '#1c130a'
      c.fillRect(w / 2 - 2, 0, 4, h) // iki kanadın birleştiği yer
    })
    const kapiM = new THREE.MeshStandardMaterial({ map: kapi, metalness: 0.8, roughness: 0.44 })
    const kat = tuval(128, 56, (c, w, h) => {
      c.fillStyle = '#0d0f12'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffb468'
      c.font = '600 40px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('27', w / 2, h / 2 + 3)
    })
    const katM = new THREE.MeshBasicMaterial({ map: kat })
    this.kabinIsik ??= isikliMalzeme('#ffe0b2', 1.2)
    for (const z of [1.3, 3.4]) {
      const g = grupKoy(u, [11, 0, z])
      for (const [w, h, d, x, y, zz] of [
        [1.8, 2.96, 0.1, 0, 1.48, -0.95],
        [1.8, 2.96, 0.1, 0, 1.48, 0.95],
        [0.1, 2.96, 2, 0.85, 1.48, 0]
      ])
        kutuKoy(g, w, h, d, MALZEME.mat, [x, y, zz]) // kuyu duvarları
      kutuKoy(g, 1.6, 0.03, 1.74, MALZEME.lacivertMermer, [0, 0.02, 0])
      kutuKoy(g, 0.02, 2.1, 1.5, MALZEME.krom, [0.78, 1.2, 0])
      for (const s of [-1, 1]) {
        kutuKoy(g, 1.5, 2.3, 0.02, MALZEME.ceviz, [0, 1.2, s * 0.86])
        kutuKoy(g, 1.4, 0.03, 0.04, MALZEME.pirinc, [0, 0.95, s * 0.83], { r: 0.012 })
        kutuKoy(g, 1.3, 0.02, 0.05, this.kabinIsik, [0, 0.05, s * 0.8], { golge: false })
        kutuKoy(g, 0.14, 2.5, 0.07, MALZEME.pirincKoyu, [-0.88, 1.25, s * 0.92], { r: 0.008 })
      }
      kutuKoy(g, 0.05, 2.34, 1.78, MALZEME.pirincKoyu, [-0.8, 1.17, 0])
      duzlemKoy(g, 1.78, 2.34, kapiM, [-0.828, 1.17, 0], { don: [0, -Math.PI / 2, 0], uv: 1 }) // kapı
      kutuKoy(g, 0.14, 0.16, 1.91, MALZEME.pirincKoyu, [-0.88, 2.42, 0], { r: 0.008 })
      duzlemKoy(g, 0.27, 0.118, katM, [-0.952, 2.42, 0], { don: [0, -Math.PI / 2, 0], uv: 1 }) // kat göstergesi
    }
    // Mermer kaplama: kapıların üstü, arası ve iki yanı
    kutuKoy(u, 0.1, 0.46, 4.18, MALZEME.lacivertMermer, [X0, 2.73, 2.34])
    for (const [z, en] of [
      [0.3, 0.1],
      [2.35, 0.2],
      [4.39, 0.08]
    ])
      kutuKoy(u, 0.1, 2.5, en, MALZEME.lacivertMermer, [X0, 1.25, z])
    kutuKoy(u, 1.86, 2.96, 0.05, MALZEME.siva, [11.07, 1.48, 0.27])
    // Çağrı düğmesi
    kutuKoy(u, 0.012, 0.2, 0.09, MALZEME.pirincKoyu, [X0 - 0.056, 1.12, 2.35], { r: 0.005 })
    for (const y of [1.155, 1.085])
      silindirKoy(u, 0.016, 0.016, 0.01, isikliMalzeme('#ffd9a0', y > 1.1 ? 1.6 : 0.3), [X0 - 0.064, y, 2.35], {
        don: [0, 0, Math.PI / 2],
        seg: 20,
        golge: false
      })
    // Tavandaki gömme ışıklar
    for (const z of [1.3, 3.4]) {
      silindirKoy(u, 0.085, 0.085, 0.012, MALZEME.pirincKoyu, [9.05, 2.952, z], { seg: 28, golge: false })
      silindirKoy(u, 0.065, 0.065, 0.014, isikliMalzeme('#fff0d6', 2), [9.05, 2.95, z], { seg: 28, golge: false })
    }
  }
  kur(ilerle) {
    return (this.sozu ??= (async () => {
      await this.mimari()
      await nefes()
      const l = Object.keys(ODALAR)
      for (const o of l) {
        await this.odaKur(o)
        ilerle?.(this.hazirOda.size / l.length)
        await nefes()
      }
    })())
  }
  guncelle(dt, t, gor) {
    let kirli = false
    for (const id in this.cihaz) {
      const d = this.cihaz[id]
      if (gor && !gor(d.c.oda)) continue
      if (d.tik(durum[id], t, dt, durum) === true) kirli = true
    }
    const m = this.cihaz.masa && this.cihaz.masa.ust?.position.y
    if (m) for (const i of ['pc', 'masalamba', 'gurultu']) if (this.cihaz[i]) this.cihaz[i].g.position.y = m - 0.74
    if (kirli) this.golgeKirli = true
    // Oda ışıkları cihaz durumlarını izler
    const L = (i, c, s) => {
        const l = this.isik[i]
        l.color.lerp(new THREE.Color(c), 1 - Math.exp(-5 * dt))
        l.intensity = yaklas(l.intensity, s, dt, 5)
      },
      gun = genel.gece ? 1 : 0.55
    for (const o in ODALAR) {
      const s = durum['isik-' + o]
      L(o, s.renk, s.on ? (s.bri / 100) * (8 + ODALAR[o].m2 * 0.42) * gun : 0.0)
      if (this.gizli?.[o]) {
        this.gizli[o].emissive.set(s.renk)
        this.gizli[o].emissiveIntensity = s.on ? 0.25 + (s.bri / 100) * 1.1 : 0
      }
    }
    const d = durum
    L(
      'tv',
      { film: '#ffa860', muzik: '#8fb0ff', belgesel: '#9fc4ea', ev: '#6f93c9' }[d.tv.app],
      d.tv.on ? ((3 + Math.sin(t * 2.7) * 0.7 + Math.sin(t * 7.1) * 0.4) * d.tv.bri) / 60 : 0
    )
    L(
      'somine',
      '#ff7a2a',
      d.somine.on ? (d.somine.alev / 100) * (11 + Math.sin(t * 9) * 1.6 + Math.sin(t * 23) * 1.1) : 0
    )
    L('basucu', d.basucu.renk, d.basucu.on ? (d.basucu.bri / 100) * 7 : 0)
    if (d.alarm.on) L('basucu', '#ffb070', 14)
    L('gecelamba', d.gecelamba.renk, d.gecelamba.on ? (d.gecelamba.bri / 100) * 7 : 0)
    L('masalamba', d.masalamba.renk, d.masalamba.on ? (d.masalamba.bri / 100) * 8 : 0)
    L('lobi', '#ffe0ba', 17 * gun)
    L('makyaj', '#fff3e2', d.makyaj.on ? (d.makyaj.bri / 100) * 4 : 0)
  }
}
const gorunmez = new THREE.MeshBasicMaterial({ visible: false })
