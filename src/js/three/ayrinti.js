// Evi yaşanır gösteren küçük parçalar: dokuma halılar, atılmış bir battaniye, terlikler, kitaplar
import {
  mobil,
  THREE,
  MALZEME,
  grupKoy,
  kutuKoy,
  silindirKoy,
  kureKoy,
  halkaKoy,
  tornaKoy,
  duzlemKoy,
  boruKoy,
  parcaKoy,
  tuval,
  isikliMalzeme,
  ozelMalzeme,
  rasgele
} from './lib3.js'
const P = Math.PI
const R = {
  lacivert: '#22395f',
  koyu: '#182b4a',
  acik: '#36568a',
  krem: '#e2d3b6',
  kum: '#cdb893',
  bronz: '#b3844c',
  kiremit: '#9c5133',
  cam: '#6f8f86'
}

// --- Halılar: desen tuvalde dokunur, kabartma havlu dokusundan gelir ---
const cizgi = (c, W, H, ic, kal, renk) => {
  c.strokeStyle = renk
  c.lineWidth = kal
  c.strokeRect(ic, ic, W - 2 * ic, H - 2 * ic)
}
// Balık pulu deseni
const pul = (c, W, H, r, renkler) => {
  for (let y = -r, i = 0; y < H + r * 2; y += r * 0.5, i++)
    for (let x = (i % 2) * r - r; x < W + r * 2; x += r * 2)
      renkler.forEach((k, j) => {
        c.fillStyle = k
        c.beginPath()
        c.arc(x, y, r * (1 - j / renkler.length), 0, 7)
        c.fill()
      })
}
const DESEN = {
  kemer(c, W, H, s) {
    c.save()
    pul(c, W, H, 0.2 * s, ['#4a6a9c', R.lacivert, R.acik, R.lacivert, '#2b4672', R.lacivert])
    c.restore()
    c.fillStyle = R.koyu
    for (const [x, y, w, h] of [
      [0, 0, W, 0.26 * s],
      [0, H - 0.26 * s, W, 0.26 * s],
      [0, 0, 0.26 * s, H],
      [W - 0.26 * s, 0, 0.26 * s, H]
    ])
      c.fillRect(x, y, w, h)
    cizgi(c, W, H, 0.11 * s, 0.032 * s, R.krem)
    cizgi(c, W, H, 0.19 * s, 0.014 * s, R.bronz)
    cizgi(c, W, H, 0.26 * s, 0.02 * s, R.krem)
  },
  krem(c, W, H, s) {
    c.fillStyle = R.krem
    c.fillRect(0, 0, W, H)
    c.strokeStyle = '#cbb68f'
    c.lineWidth = 0.018 * s
    const a = 0.46 * s
    for (let k = -Math.ceil(H / a); k < Math.ceil(W / a) + 1; k++)
      for (const y of [1, -1]) {
        c.beginPath()
        c.moveTo(k * a + (y > 0 ? 0 : H), 0)
        c.lineTo(k * a + (y > 0 ? H : 0), H)
        c.stroke()
      }
    c.fillStyle = '#b99a6b'
    for (let i = 0; (i * a) / 2 < W; i++)
      for (let j = 0; (j * a) / 2 < H; j++)
        if ((i + j) % 2 === 0) {
          c.save()
          c.translate((i * a) / 2, (j * a) / 2)
          c.rotate(P / 4)
          c.fillRect(-0.02 * s, -0.02 * s, 0.04 * s, 0.04 * s)
          c.restore()
        }
    c.fillStyle = '#eadcc2'
    for (const [x, y, w, h] of [
      [0, 0, W, 0.2 * s],
      [0, H - 0.2 * s, W, 0.2 * s],
      [0, 0, 0.2 * s, H],
      [W - 0.2 * s, 0, 0.2 * s, H]
    ])
      c.fillRect(x, y, w, h)
    cizgi(c, W, H, 0.1 * s, 0.045 * s, R.lacivert)
    cizgi(c, W, H, 0.2 * s, 0.012 * s, R.bronz)
  },
  kosu(c, W, H, s) {
    c.fillStyle = R.lacivert
    c.fillRect(0, 0, W, H)
    const a = 1.02 * s,
      m = H / 2
    for (let x = a / 2; x < W; x += a) {
      for (const [r, k] of [
        [0.36, R.krem],
        [0.33, R.koyu],
        [0.24, R.bronz],
        [0.215, R.lacivert],
        [0.12, R.krem],
        [0.08, R.koyu]
      ]) {
        c.fillStyle = k
        c.beginPath()
        c.moveTo(x - r * 1.25 * s, m)
        c.lineTo(x, m - r * s)
        c.lineTo(x + r * 1.25 * s, m)
        c.lineTo(x, m + r * s)
        c.fill()
      }
      c.fillStyle = R.krem
      for (const q of [-1, 1]) {
        c.beginPath()
        c.arc(x + a / 2, m + q * 0.2 * s, 0.026 * s, 0, 7)
        c.fill()
      }
    }
    cizgi(c, W, H, 0.05 * s, 0.03 * s, R.krem)
    cizgi(c, W, H, 0.1 * s, 0.012 * s, R.bronz)
  },
  kilim(c, W, H, s) {
    const b = [
      [0.12, R.krem],
      [0.03, R.kiremit],
      [0.05, R.krem],
      [0.16, R.lacivert],
      [0.03, R.krem],
      [0.09, R.kiremit],
      [0.05, R.krem],
      [0.03, R.bronz],
      [0.14, R.krem],
      [0.05, R.cam]
    ]
    let x = 0,
      i = 0
    while (x < W) {
      const [w, k] = b[i++ % b.length]
      c.fillStyle = k
      c.fillRect(x, 0, w * s + 1, H)
      if (w > 0.1) {
        c.fillStyle = k === R.krem ? R.lacivert : R.krem
        const u = 0.11 * s
        for (let y = 0; y < H + u; y += u) {
          c.beginPath()
          c.moveTo(x + (w * s) / 2 - 0.03 * s, y)
          c.lineTo(x + (w * s) / 2, y - 0.03 * s)
          c.lineTo(x + (w * s) / 2 + 0.03 * s, y)
          c.lineTo(x + (w * s) / 2, y + 0.03 * s)
          c.fill()
        }
      }
      x += w * s
    }
  },
  gunes(c, W, H, s) {
    c.fillStyle = R.krem
    c.fillRect(0, 0, W, H)
    c.save()
    c.translate(W / 2, H / 2)
    const r = W / 2
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i % 2 ? '#d8c5a1' : R.krem
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, r * 0.84, (i / 48) * 2 * P, ((i + 1) / 48) * 2 * P)
      c.fill()
    }
    for (const [q, w, k] of [
      [0.94, 0.05, R.lacivert],
      [0.86, 0.014, R.bronz],
      [0.44, 0.02, R.bronz]
    ]) {
      c.strokeStyle = k
      c.lineWidth = w * r
      c.beginPath()
      c.arc(0, 0, q * r, 0, 7)
      c.stroke()
    }
    c.fillStyle = '#ead9ba'
    c.beginPath()
    c.arc(0, 0, r * 0.42, 0, 7)
    c.fill()
    c.restore()
  },
  gece(c, W, H, s) {
    c.fillStyle = R.krem
    c.fillRect(0, 0, W, H)
    const r = W / 2,
      q = rasgele(8)
    c.save()
    c.translate(r, r)
    c.fillStyle = R.lacivert
    c.beginPath()
    c.arc(0, 0, r * 0.87, 0, 7)
    c.fill()
    c.strokeStyle = R.bronz
    c.lineWidth = r * 0.014
    c.beginPath()
    c.arc(0, 0, r * 0.81, 0, 7)
    c.stroke()
    const yil = (x, y, b, k) => {
      c.fillStyle = k
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * P - P / 2,
          e = i % 2 ? b * 0.45 : b
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y + Math.sin(a) * e)
      }
      c.fill()
    }
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        u = r * 0.74 * Math.sqrt((i + 0.6) / 24)
      if (Math.hypot(Math.cos(a) * u + r * 0.22, Math.sin(a) * u) < r * 0.36) continue
      yil(Math.cos(a) * u, Math.sin(a) * u, r * (0.03 + q() * 0.04), i % 4 ? R.krem : '#e0b978')
    }
    c.fillStyle = '#ecd9ad'
    c.beginPath()
    c.arc(-r * 0.22, 0, r * 0.27, 0, 7)
    c.fill()
    c.fillStyle = R.lacivert
    c.beginPath()
    c.arc(-r * 0.11, -r * 0.05, r * 0.235, 0, 7)
    c.fill()
    c.restore()
  },
  paspas(c, W, H, s) {
    c.fillStyle = '#efe6d4'
    c.fillRect(0, 0, W, H)
    c.fillStyle = R.lacivert
    for (const x of [0.09, 0.15]) {
      c.fillRect(x * s, 0, 0.022 * s, H)
      c.fillRect(W - (x + 0.022) * s, 0, 0.022 * s, H)
    }
  }
}
const bellek = {}
// Halının iplik dokusu
function dokuma(tip, w, d) {
  return (bellek[tip + w + d] ??= (() => {
    const s = Math.min(mobil ? 190 : 300, (mobil ? 1024 : 2048) / w),
      t = tuval(Math.round(w * s), Math.round(d * s), (c, W, H) => {
        DESEN[tip](c, W, H, s)
        const g = c.getImageData(0, 0, W, H),
          p = g.data,
          q = rasgele(5) // ilmek dokusu
        for (let i = 0, y = 0; y < H; y++)
          for (let x = 0; x < W; x++, i += 4) {
            const n = 1 + (q() - 0.5) * 0.2 - (y % 4 === 0 ? 0.07 : 0) - ((x + ((y >> 2) & 1) * 2) % 4 === 0 ? 0.05 : 0)
            p[i] *= n
            p[i + 1] *= n
            p[i + 2] *= n
          }
        c.putImageData(g, 0, 0)
      })
    t.channel = 1
    t.anisotropy = 8
    const m = new THREE.MeshStandardMaterial({ map: t, normalMap: MALZEME.hali.normalMap, roughness: 0.96 })
    m.normalScale.setScalar(1.3)
    m.userData.ts = 0.5
    return m
  })())
}
// Desenli halı ve püskülleri
export function hali(u, x, z, w, d, tip, yuvarlak) {
  const g = yuvarlak ? new THREE.CylinderGeometry(w / 2, w / 2 + 0.012, 0.022, 72) : new THREE.BoxGeometry(w, 0.022, d),
    p = g.attributes.position,
    uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / (w + 0.03) + 0.5
    uv[i * 2 + 1] = 0.5 - p.getZ(i) / (d + 0.03)
  }
  g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2))
  const m = parcaKoy(u, g, dokuma(tip, w, d), [x, 0.012, z])
  m.castShadow = false
  // Kısa kenarlarda saçak
  if (!yuvarlak && tip !== 'paspas') {
    const n = Math.round(d / 0.035),
      im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.004, 0.008), ozelMalzeme('#e6d8bd', 1), n * 2),
      o = new THREE.Object3D(),
      q = rasgele(3)
    for (let i = 0; i < n; i++)
      for (const s of [0, 1]) {
        o.position.set(x + (s ? 1 : -1) * (w / 2 + 0.03), 0.005, z - d / 2 + ((i + 0.5) / n) * d)
        o.rotation.y = (q() - 0.5) * 0.35
        o.updateMatrix()
        im.setMatrixAt(i * 2 + s, o.matrix)
      }
    im.receiveShadow = true
    u.add(im)
  }
  return m
}

// --- Kumaş örtü: yol boyunca serilir. Kıvrımlar uçlara doğru derinleşir, kenarlar hafif eğri düşer, uçlarında saçak vardır ---
function ortu(u, nok, x0, x1, mat, kat = 0.008) {
  const yol = new THREE.CatmullRomCurve3(nok.map(([y, z]) => new THREE.Vector3(0, y, z)))
  const g = new THREE.PlaneGeometry(1, 1, 40, 64),
    p = g.attributes.position,
    n = new THREE.Vector3()
  // a: enine (0-1), b: boyuna (0-1). Bir noktanın örtüdeki yerini verir
  const yer = (a, b) => {
    const q = yol.getPoint(b),
      t = yol.getTangent(b),
      uc = Math.abs(b - 0.5) * 2,
      derin = kat * (0.5 + uc * uc * 1.9)
    const w =
      (Math.sin(a * 23 + b * 2.6) * 0.55 + Math.sin(a * 11 - b * 4 + 1.3) * 0.8 + Math.sin(a * 41 + 2) * 0.16) * derin
    n.set(0, -t.z, t.y)
    const kenar = (a - 0.5) * (1 - uc * 0.09) + 0.5 // uçlara doğru biraz toplanır
    return [
      x0 + (x1 - x0) * kenar + Math.sin(b * 6.4) * 0.014 * (a < 0.5 ? 1 : 0.7),
      q.y + n.y * (w + derin),
      q.z + n.z * (w + derin)
    ]
  }
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...yer(p.getX(i) + 0.5, 0.5 - p.getY(i)))
  g.computeVertexNormals()
  // Saçak: iki uçta aşağı sarkan ince ipler
  const adet = 46,
    ip = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0022, 0.0014, 0.05, 5), mat, adet * 2),
    o = new THREE.Object3D()
  for (let i = 0; i < adet; i++)
    [0, 1].forEach(uc => {
      const [x, y, z] = yer(i / (adet - 1), uc)
      o.position.set(x, y - 0.022, z)
      o.rotation.z = Math.sin(i * 2.7 + uc) * 0.16
      o.rotation.x = Math.sin(i * 1.9) * 0.1
      o.updateMatrix()
      ip.setMatrixAt(i * 2 + uc, o.matrix)
    })
  ip.castShadow = true
  u.add(ip)
  return parcaKoy(u, g, mat, [0, 0, 0], { golge: true })
}
// Bir çift terlik
const terlik = (u, x, z, don, m) => {
  for (const s of [-1, 1]) {
    const g = grupKoy(u, [x, 0, z], don)
    g.translateX(s * 0.07)
    g.rotateY(s * -0.08)
    kutuKoy(g, 0.092, 0.018, 0.265, MALZEME.karamel, [0, 0.012, 0], { r: 0.009, seg: 3 })
    const k = kureKoy(g, 0.052, m, [0, 0.018, 0.058], { yari: 1, seg: 18, seg2: 10 })
    k.scale.set(0.92, 1, 1.35)
  }
}
const kitap = (u, x, y, z, don, w, h, d, m) => {
  const g = grupKoy(u, [x, y, z], don)
  kutuKoy(g, w, h, d, m, [0, h / 2, 0], { r: 0.003 })
  kutuKoy(g, w - 0.008, h - 0.008, d - 0.004, MALZEME.beyazMat, [0.005, h / 2, 0])
}
const mum = (u, x, y, z, h, r = 0.035) => {
  silindirKoy(u, r, r, h, MALZEME.beyazMat, [x, y + h / 2, z], { seg: 20 })
  const a = kureKoy(u, 0.011, isikliMalzeme('#ffb45e', 5), [x, y + h + 0.016, z], { golge: false, seg: 8, seg2: 8 })
  a.scale.y = 1.7
}
// Etiketli şişe
const sise = (u, x, y, z, h, m) => {
  tornaKoy(
    u,
    [
      [0, 0],
      [h * 0.15, 0],
      [h * 0.155, h * 0.62],
      [h * 0.05, h * 0.78],
      [h * 0.05, h * 0.95],
      [0, h * 0.95]
    ],
    m,
    [x, y, z],
    { seg: 20 }
  )
  silindirKoy(u, h * 0.045, h * 0.045, h * 0.09, MALZEME.pirinc, [x, y + h * 0.98, z], { seg: 14 })
}

// Odaya göre eşyalar. "ust" verilen noktadaki yüzeyin yüksekliğini bulur
export function ayrinti(o, u, ust) {
  const A = {
    salon() {
      const k = grupKoy(u, [-8.1, 0, -2.2], -P / 2)
      ortu(
        k,
        [
          [0.445, 0.3],
          [0.45, 0.02],
          [0.47, -0.18],
          [0.66, -0.265],
          [0.83, -0.285],
          [0.872, -0.375],
          [0.83, -0.505],
          [0.6, -0.515],
          [0.34, -0.5]
        ],
        0.62,
        1.18,
        MALZEME.battaniye
      )
      const y = ust(-9.95, -1.72)
      if (y) {
        kitap(u, -9.95, y, -1.76, 0.3, 0.24, 0.032, 0.17, MALZEME.lacivert)
        kitap(u, -9.94, y + 0.032, -1.76, -0.15, 0.2, 0.026, 0.15, MALZEME.keten)
      }
      const m = ust(-9.95, -2.68)
      if (m) {
        silindirKoy(u, 0.1, 0.1, 0.012, MALZEME.pirinc, [-9.95, m + 0.006, -2.68], { seg: 32 })
        mum(u, -9.98, m + 0.012, -2.67, 0.09)
        mum(u, -9.91, m + 0.012, -2.71, 0.055, 0.028)
      }
    },
    mutfak() {
      sise(u, -0.2, 0.92, -0.76, 0.25, ozelMalzeme('#6b7a2f', 0.08, 0, { transparent: true, opacity: 0.82 }))
      sise(u, -0.28, 0.92, -0.68, 0.2, ozelMalzeme('#3a1c12', 0.1))
      tornaKoy(
        u,
        [
          [0, 0],
          [0.045, 0],
          [0.05, 0.13],
          [0.046, 0.13],
          [0.042, 0.01],
          [0, 0.01]
        ],
        MALZEME.seramik,
        [-0.2, 0.92, -1.72],
        { seg: 24 }
      )
      for (const [a, b] of [
        [0.12, 0.3],
        [-0.14, 1.6],
        [0.08, 2.9]
      ])
        silindirKoy(u, 0.006, 0.006, 0.27, MALZEME.ceviz, [-0.2 + Math.sin(b) * 0.02, 1.05, -1.72 + a * 0.16], {
          don: [a, 0, a * 0.6],
          seg: 8
        })
      const g = grupKoy(u, [-0.722, 0, -2.17])
      for (const [y, h, m] of [
        [0.66, 0.24, MALZEME.havlu],
        [0.6, 0.02, MALZEME.lacivert],
        [0.57, 0.008, MALZEME.lacivert]
      ])
        kutuKoy(g, 0.012 + (m === MALZEME.lacivert ? 0.003 : 0), h, 0.2, m, [0, y, 0], { r: 0.003 })
    },
    yatak() {
      terlik(u, 2.05, -2.62, P * 0.52, MALZEME.haliLacivert)
      const y = ust(0.52, -5.86) || 0.7
      kitap(u, 0.5, y, -5.84, 0.4, 0.19, 0.026, 0.135, MALZEME.lacivert)
      const t = ust(2.9, -4.6)
      if (t) {
        kutuKoy(u, 0.32, 0.014, 0.46, MALZEME.ceviz, [2.9, t + 0.012, -4.55], { r: 0.006 })
        tornaKoy(
          u,
          [
            [0, 0],
            [0.022, 0],
            [0.036, 0.05],
            [0.034, 0.05],
            [0.02, 0.006],
            [0, 0.006]
          ],
          MALZEME.seramik,
          [2.86, t + 0.02, -4.44],
          { seg: 26 }
        )
        silindirKoy(u, 0.055, 0.05, 0.006, MALZEME.seramik, [2.86, t + 0.021, -4.44], { seg: 26 })
        tornaKoy(
          u,
          [
            [0, 0],
            [0.03, 0],
            [0.036, 0.06],
            [0.016, 0.1],
            [0.02, 0.13],
            [0, 0.13]
          ],
          MALZEME.lacivert,
          [2.94, t + 0.02, -4.68],
          { seg: 24 }
        )
        for (let i = 0; i < 5; i++)
          boruKoy(
            u,
            [
              [2.94, t + 0.14, -4.68],
              [2.94 + Math.cos(i * 1.3) * 0.03, t + 0.24, -4.68 + Math.sin(i * 1.3) * 0.03],
              [2.94 + Math.cos(i * 1.3) * 0.08, t + 0.31 + (i % 2) * 0.03, -4.68 + Math.sin(i * 1.3) * 0.08]
            ],
            0.0022,
            MALZEME.yaprak,
            { seg: 8, s2: 4 }
          )
      }
    },
    calisma() {
      const g = grupKoy(u, [-10.45, 0, 6.85])
      silindirKoy(g, 0.15, 0.16, 0.025, MALZEME.pirinc, [0, 0.013, 0], { seg: 40 })
      boruKoy(
        g,
        [
          [0, 0.02, 0],
          [0, 1.3, 0],
          [0.06, 1.62, -0.05],
          [0.34, 1.74, -0.26],
          [0.5, 1.6, -0.38]
        ],
        0.011,
        MALZEME.pirinc,
        { seg: 50 }
      )
      tornaKoy(
        g,
        [
          [0.045, 0.13],
          [0.06, 0.125],
          [0.15, 0],
          [0.145, 0],
          [0.055, 0.115]
        ],
        MALZEME.pirinc,
        [0.5, 1.46, -0.38],
        { seg: 36 }
      )
      kureKoy(g, 0.042, isikliMalzeme('#ffd29a', 3.2), [0.5, 1.51, -0.38], { golge: false })
      const y = ust(-8.3, 5.3)
      if (y) {
        const a = grupKoy(u, [-8.3, y, 5.3], 0.5)
        for (const s of [-1, 1]) {
          const p = new THREE.PlaneGeometry(0.15, 0.22, 10, 1),
            q = p.attributes.position
          for (let i = 0; i < q.count; i++) {
            const t = (q.getX(i) * s + 0.075) / 0.15
            q.setZ(i, Math.sin(t * P * 0.9) * 0.018 + 0.006)
          }
          p.computeVertexNormals()
          parcaKoy(a, p, MALZEME.kagit, [s * 0.075, 0.004, 0], { don: [-P / 2, 0, 0], golge: false })
        }
        kutuKoy(a, 0.31, 0.005, 0.225, MALZEME.lacivert, [0, 0.003, 0])
      }
      terlik(u, -8.75, 6.55, 2.4, MALZEME.kadife)
    },
    cocuk() {
      const n = 15
      boruKoy(
        u,
        Array.from({ length: 9 }, (_, i) => [7.87, 2.5 - Math.sin((i / 8) * P) * 0.14, 3.9 + (i / 8) * 3.7]),
        0.004,
        MALZEME.beyazMat,
        { seg: 40, s2: 5 }
      )
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          s = new THREE.Shape()
        s.moveTo(-0.085, 0)
        s.lineTo(0.085, 0)
        s.lineTo(0, -0.19)
        s.closePath()
        parcaKoy(
          u,
          new THREE.ShapeGeometry(s),
          [MALZEME.bayrak1, MALZEME.bayrak2, MALZEME.bayrak3, MALZEME.bayrak4][i % 4],
          [7.865, 2.5 - Math.sin(t * P) * 0.14, 3.9 + t * 3.7],
          { don: [0, -P / 2, 0], golge: false }
        )
      }
      for (let i = 0; i < 6; i++)
        silindirKoy(
          u,
          0.005,
          0.005,
          0.09,
          [MALZEME.kan, MALZEME.karamel, MALZEME.lacivert, MALZEME.yaprak][i % 4],
          [7.4 + ((i * 37) % 9) * 0.012, 0.735, 5.62 + i * 0.022],
          { don: [P / 2, 0, i * 0.7], seg: 7 }
        )
    },
    banyo2() {
      const y = ust(-1.55, 7.02) || 0.58
      kutuKoy(u, 0.17, 0.018, 0.84, MALZEME.ceviz, [-1.5, y + 0.012, 7.35], { r: 0.006 })
      mum(u, -1.5, y + 0.021, 7.14, 0.07, 0.03)
      kitap(u, -1.5, y + 0.021, 7.42, 0.2, 0.11, 0.018, 0.16, MALZEME.keten)
      for (const [x, z, h] of [
        [-3.55, 7.62, 0.2],
        [-3.42, 7.5, 0.13],
        [-3.6, 7.46, 0.08]
      ])
        mum(u, x, 0, z, h, 0.04)
    },
    banyo1() {
      for (const [x, h] of [
        [8.98, 0.12],
        [8.86, 0.08]
      ])
        mum(u, x, 0.42, -7.6, h, 0.032)
    },
    balkon() {
      const y = ust(-6.02, -6.72)
      if (y > 0.5)
        for (const [x, z] of [
          [-6.02, -6.72],
          [-6.38, -7.06]
        ]) {
          silindirKoy(u, 0.03, 0.025, 0.11, MALZEME.cam, [x, y + 0.055, z], { seg: 20 })
          silindirKoy(
            u,
            0.026,
            0.022,
            0.075,
            ozelMalzeme('#e9b44c', 0.1, 0, { transparent: true, opacity: 0.75 }),
            [x, y + 0.042, z],
            {
              seg: 20,
              golge: false
            }
          )
        }
    },
    koridor() {
      const g = grupKoy(u, [7.5, 0, 2.66])
      silindirKoy(g, 0.1, 0.085, 0.46, MALZEME.pirinc, [0, 0.23, 0], { seg: 30, acik: 1 })
      silindirKoy(g, 0.085, 0.085, 0.01, MALZEME.pirincKoyu, [0, 0.01, 0])
      for (const [x, m, d] of [
        [-0.03, MALZEME.lacivert, 0.1],
        [0.035, MALZEME.kan, -0.12]
      ]) {
        const s = grupKoy(g, [x, 0.02, 0])
        s.rotation.z = d
        tornaKoy(
          s,
          [
            [0, 0.02],
            [0.012, 0.06],
            [0.03, 0.5],
            [0.026, 0.56],
            [0.006, 0.62],
            [0.006, 0.7],
            [0, 0.7]
          ],
          m,
          [0, 0, 0],
          { seg: 10 }
        )
        halkaKoy(s, 0.035, 0.007, MALZEME.ceviz, [0.035, 0.72, 0], { yay: P, seg: 18, s2: 6 })
      }
    }
  }
  A[o]?.()
}
