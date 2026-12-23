// Evi yaşanır gösteren küçük parçalar: dokuma halılar, atılmış bir battaniye, terlikler, kitaplar
import { mobil, THREE, M, G, B, S, K, H, L, D2, Boru, mk, tuval, isikli, ozel, rasgele } from './lib3.js'
const P = Math.PI
const R = { lacivert: '#22395f', koyu: '#182b4a', acik: '#36568a', krem: '#e2d3b6', kum: '#cdb893', bronz: '#b3844c', kiremit: '#9c5133', cam: '#6f8f86' }

// --- Halılar: desen tuvalde dokunur, kabartma havlu dokusundan gelir ---
const cizgi = (c, W, H, ic, kal, renk) => { c.strokeStyle = renk; c.lineWidth = kal; c.strokeRect(ic, ic, W - 2 * ic, H - 2 * ic) }
const pul = (c, W, H, r, renkler) => { for (let y = -r, i = 0; y < H + r * 2; y += r * .5, i++) for (let x = (i % 2) * r - r; x < W + r * 2; x += r * 2) renkler.forEach((k, j) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r * (1 - j / renkler.length), 0, 7); c.fill() }) }
const DESEN = {
  kemer(c, W, H, s) { c.save(); pul(c, W, H, .2 * s, ['#4a6a9c', R.lacivert, R.acik, R.lacivert, '#2b4672', R.lacivert]); c.restore(); c.fillStyle = R.koyu; for (const [x, y, w, h] of [[0, 0, W, .26 * s], [0, H - .26 * s, W, .26 * s], [0, 0, .26 * s, H], [W - .26 * s, 0, .26 * s, H]]) c.fillRect(x, y, w, h); cizgi(c, W, H, .11 * s, .032 * s, R.krem); cizgi(c, W, H, .19 * s, .014 * s, R.bronz); cizgi(c, W, H, .26 * s, .02 * s, R.krem) },
  krem(c, W, H, s) { c.fillStyle = R.krem; c.fillRect(0, 0, W, H); c.strokeStyle = '#cbb68f'; c.lineWidth = .018 * s; const a = .46 * s; for (let k = -Math.ceil(H / a); k < Math.ceil(W / a) + 1; k++) for (const y of [1, -1]) { c.beginPath(); c.moveTo(k * a + (y > 0 ? 0 : H), 0); c.lineTo(k * a + (y > 0 ? H : 0), H); c.stroke() } c.fillStyle = '#b99a6b'; for (let i = 0; i * a / 2 < W; i++) for (let j = 0; j * a / 2 < H; j++) if ((i + j) % 2 === 0) { c.save(); c.translate(i * a / 2, j * a / 2); c.rotate(P / 4); c.fillRect(-.02 * s, -.02 * s, .04 * s, .04 * s); c.restore() } c.fillStyle = '#eadcc2'; for (const [x, y, w, h] of [[0, 0, W, .2 * s], [0, H - .2 * s, W, .2 * s], [0, 0, .2 * s, H], [W - .2 * s, 0, .2 * s, H]]) c.fillRect(x, y, w, h); cizgi(c, W, H, .1 * s, .045 * s, R.lacivert); cizgi(c, W, H, .2 * s, .012 * s, R.bronz) },
  kosu(c, W, H, s) { c.fillStyle = R.lacivert; c.fillRect(0, 0, W, H); const a = 1.02 * s, m = H / 2; for (let x = a / 2; x < W; x += a) { for (const [r, k] of [[.36, R.krem], [.33, R.koyu], [.24, R.bronz], [.215, R.lacivert], [.12, R.krem], [.08, R.koyu]]) { c.fillStyle = k; c.beginPath(); c.moveTo(x - r * 1.25 * s, m); c.lineTo(x, m - r * s); c.lineTo(x + r * 1.25 * s, m); c.lineTo(x, m + r * s); c.fill() } c.fillStyle = R.krem; for (const q of [-1, 1]) { c.beginPath(); c.arc(x + a / 2, m + q * .2 * s, .026 * s, 0, 7); c.fill() } } cizgi(c, W, H, .05 * s, .03 * s, R.krem); cizgi(c, W, H, .1 * s, .012 * s, R.bronz) },
  kilim(c, W, H, s) { const b = [[.12, R.krem], [.03, R.kiremit], [.05, R.krem], [.16, R.lacivert], [.03, R.krem], [.09, R.kiremit], [.05, R.krem], [.03, R.bronz], [.14, R.krem], [.05, R.cam]]; let x = 0, i = 0; while (x < W) { const [w, k] = b[i++ % b.length]; c.fillStyle = k; c.fillRect(x, 0, w * s + 1, H); if (w > .1) { c.fillStyle = k === R.krem ? R.lacivert : R.krem; const u = .11 * s; for (let y = 0; y < H + u; y += u) { c.beginPath(); c.moveTo(x + w * s / 2 - .03 * s, y); c.lineTo(x + w * s / 2, y - .03 * s); c.lineTo(x + w * s / 2 + .03 * s, y); c.lineTo(x + w * s / 2, y + .03 * s); c.fill() } } x += w * s } },
  gunes(c, W, H, s) { c.fillStyle = R.krem; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); const r = W / 2; for (let i = 0; i < 48; i++) { c.fillStyle = i % 2 ? '#d8c5a1' : R.krem; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * .84, i / 48 * 2 * P, (i + 1) / 48 * 2 * P); c.fill() } for (const [q, w, k] of [[.94, .05, R.lacivert], [.86, .014, R.bronz], [.44, .02, R.bronz]]) { c.strokeStyle = k; c.lineWidth = w * r; c.beginPath(); c.arc(0, 0, q * r, 0, 7); c.stroke() } c.fillStyle = '#ead9ba'; c.beginPath(); c.arc(0, 0, r * .42, 0, 7); c.fill(); c.restore() },
  gece(c, W, H, s) { c.fillStyle = R.krem; c.fillRect(0, 0, W, H); const r = W / 2, q = rasgele(8); c.save(); c.translate(r, r); c.fillStyle = R.lacivert; c.beginPath(); c.arc(0, 0, r * .87, 0, 7); c.fill(); c.strokeStyle = R.bronz; c.lineWidth = r * .014; c.beginPath(); c.arc(0, 0, r * .81, 0, 7); c.stroke(); const yil = (x, y, b, k) => { c.fillStyle = k; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * P - P / 2, e = i % 2 ? b * .45 : b; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y + Math.sin(a) * e) } c.fill() }; for (let i = 0; i < 24; i++) { const a = i * 2.4, u = r * .74 * Math.sqrt((i + .6) / 24); if (Math.hypot(Math.cos(a) * u + r * .22, Math.sin(a) * u) < r * .36) continue; yil(Math.cos(a) * u, Math.sin(a) * u, r * (.03 + q() * .04), i % 4 ? R.krem : '#e0b978') } c.fillStyle = '#ecd9ad'; c.beginPath(); c.arc(-r * .22, 0, r * .27, 0, 7); c.fill(); c.fillStyle = R.lacivert; c.beginPath(); c.arc(-r * .11, -r * .05, r * .235, 0, 7); c.fill(); c.restore() },
  paspas(c, W, H, s) { c.fillStyle = '#efe6d4'; c.fillRect(0, 0, W, H); c.fillStyle = R.lacivert; for (const x of [.09, .15]) { c.fillRect(x * s, 0, .022 * s, H); c.fillRect(W - (x + .022) * s, 0, .022 * s, H) } }
}
const bellek = {}
function dokuma(tip, w, d) {
  return (bellek[tip + w + d] ??= (() => {
    const s = Math.min(mobil ? 190 : 300, (mobil ? 1024 : 2048) / w), t = tuval(Math.round(w * s), Math.round(d * s), (c, W, H) => {
      DESEN[tip](c, W, H, s); const g = c.getImageData(0, 0, W, H), p = g.data, q = rasgele(5) // ilmek dokusu
      for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const n = 1 + (q() - .5) * .2 - ((y % 4) === 0 ? .07 : 0) - ((x + (y >> 2 & 1) * 2) % 4 === 0 ? .05 : 0); p[i] *= n; p[i + 1] *= n; p[i + 2] *= n } c.putImageData(g, 0, 0) })
    t.channel = 1; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, normalMap: M.hali.normalMap, roughness: .96 }); m.normalScale.setScalar(1.3); m.userData.ts = .5; return m
  })())
}
export function hali(u, x, z, w, d, tip, yuvarlak) {
  const g = yuvarlak ? new THREE.CylinderGeometry(w / 2, w / 2 + .012, .022, 72) : new THREE.BoxGeometry(w, .022, d), p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / (w + .03) + .5; uv[i * 2 + 1] = .5 - p.getZ(i) / (d + .03) }
  g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); const m = mk(u, g, dokuma(tip, w, d), [x, .012, z]); m.castShadow = false
  // Kısa kenarlarda saçak
  if (!yuvarlak && tip !== 'paspas') { const n = Math.round(d / .035), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .004, .008), ozel('#e6d8bd', 1), n * 2), o = new THREE.Object3D(), q = rasgele(3); for (let i = 0; i < n; i++) for (const s of [0, 1]) { o.position.set(x + (s ? 1 : -1) * (w / 2 + .03), .005, z - d / 2 + (i + .5) / n * d); o.rotation.y = (q() - .5) * .35; o.updateMatrix(); im.setMatrixAt(i * 2 + s, o.matrix) } im.receiveShadow = true; u.add(im) }
  return m
}

// --- Kumaş örtü: yol boyunca serilir. Kıvrımlar uçlara doğru derinleşir, kenarlar hafif eğri düşer, uçlarında saçak vardır ---
function ortu(u, nok, x0, x1, mat, kat = .008) {
  const yol = new THREE.CatmullRomCurve3(nok.map(([y, z]) => new THREE.Vector3(0, y, z)))
  const g = new THREE.PlaneGeometry(1, 1, 40, 64), p = g.attributes.position, n = new THREE.Vector3()
  // a: enine (0-1), b: boyuna (0-1). Bir noktanın örtüdeki yerini verir
  const yer = (a, b) => {
    const q = yol.getPoint(b), t = yol.getTangent(b), uc = Math.abs(b - .5) * 2, derin = kat * (.5 + uc * uc * 1.9)
    const w = (Math.sin(a * 23 + b * 2.6) * .55 + Math.sin(a * 11 - b * 4 + 1.3) * .8 + Math.sin(a * 41 + 2) * .16) * derin
    n.set(0, -t.z, t.y)
    const kenar = (a - .5) * (1 - uc * .09) + .5 // uçlara doğru biraz toplanır
    return [x0 + (x1 - x0) * kenar + Math.sin(b * 6.4) * .014 * (a < .5 ? 1 : .7), q.y + n.y * (w + derin), q.z + n.z * (w + derin)]
  }
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...yer(p.getX(i) + .5, .5 - p.getY(i)))
  g.computeVertexNormals()
  // Saçak: iki uçta aşağı sarkan ince ipler
  const adet = 46, ip = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0022, .0014, .05, 5), mat, adet * 2), o = new THREE.Object3D()
  for (let i = 0; i < adet; i++) [0, 1].forEach(uc => { const [x, y, z] = yer(i / (adet - 1), uc); o.position.set(x, y - .022, z); o.rotation.z = Math.sin(i * 2.7 + uc) * .16; o.rotation.x = Math.sin(i * 1.9) * .1; o.updateMatrix(); ip.setMatrixAt(i * 2 + uc, o.matrix) })
  ip.castShadow = true; u.add(ip)
  return mk(u, g, mat, [0, 0, 0], { golge: true })
}
const terlik = (u, x, z, don, m) => { for (const s of [-1, 1]) { const g = G(u, [x, 0, z], don); g.translateX(s * .07); g.rotateY(s * -.08); B(g, .092, .018, .265, M.karamel, [0, .012, 0], { r: .009, seg: 3 }); const k = K(g, .052, m, [0, .018, .058], { yari: 1, seg: 18, seg2: 10 }); k.scale.set(.92, 1, 1.35) } }
const kitap = (u, x, y, z, don, w, h, d, m) => { const g = G(u, [x, y, z], don); B(g, w, h, d, m, [0, h / 2, 0], { r: .003 }); B(g, w - .008, h - .008, d - .004, M.beyazMat, [.005, h / 2, 0]) }
const mum = (u, x, y, z, h, r = .035) => { S(u, r, r, h, M.beyazMat, [x, y + h / 2, z], { seg: 20 }); const a = K(u, .011, isikli('#ffb45e', 5), [x, y + h + .016, z], { golge: false, seg: 8, seg2: 8 }); a.scale.y = 1.7 }
const sise = (u, x, y, z, h, m) => { L(u, [[0, 0], [h * .15, 0], [h * .155, h * .62], [h * .05, h * .78], [h * .05, h * .95], [0, h * .95]], m, [x, y, z], { seg: 20 }); S(u, h * .045, h * .045, h * .09, M.pirinc, [x, y + h * .98, z], { seg: 14 }) }

// Odaya göre eşyalar. "ust" verilen noktadaki yüzeyin yüksekliğini bulur
export function ayrinti(o, u, ust) {
  const A = {
    salon() {
      const k = G(u, [-8.1, 0, -2.2], -P / 2); ortu(k, [[.445, .30], [.45, .02], [.47, -.18], [.66, -.265], [.83, -.285], [.872, -.375], [.83, -.505], [.60, -.515], [.34, -.50]], .62, 1.18, M.battaniye)
      const y = ust(-9.95, -1.72); if (y) { kitap(u, -9.95, y, -1.76, .3, .24, .032, .17, M.lacivert); kitap(u, -9.94, y + .032, -1.76, -.15, .2, .026, .15, M.keten) }
      const m = ust(-9.95, -2.68); if (m) { S(u, .1, .1, .012, M.pirinc, [-9.95, m + .006, -2.68], { seg: 32 }); mum(u, -9.98, m + .012, -2.67, .09); mum(u, -9.91, m + .012, -2.71, .055, .028) }
    },
    mutfak() {
      sise(u, -.2, .92, -.76, .25, ozel('#6b7a2f', .08, 0, { transparent: true, opacity: .82 })); sise(u, -.28, .92, -.68, .2, ozel('#3a1c12', .1)); L(u, [[0, 0], [.045, 0], [.05, .13], [.046, .13], [.042, .01], [0, .01]], M.seramik, [-.2, .92, -1.72], { seg: 24 }); for (const [a, b] of [[.12, .3], [-.14, 1.6], [.08, 2.9]]) S(u, .006, .006, .27, M.ceviz, [-.2 + Math.sin(b) * .02, 1.05, -1.72 + a * .16], { don: [a, 0, a * .6], seg: 8 })
      const g = G(u, [-.722, 0, -2.17]); for (const [y, h, m] of [[.66, .24, M.havlu], [.6, .02, M.lacivert], [.57, .008, M.lacivert]]) B(g, .012 + (m === M.lacivert ? .003 : 0), h, .2, m, [0, y, 0], { r: .003 })
    },
    yatak() {
      terlik(u, 2.05, -2.62, P * .52, M.haliLacivert); const y = ust(.52, -5.86) || .7; kitap(u, .5, y, -5.84, .4, .19, .026, .135, M.lacivert); const t = ust(2.9, -4.6)
      if (t) { B(u, .32, .014, .46, M.ceviz, [2.9, t + .012, -4.55], { r: .006 }); L(u, [[0, 0], [.022, 0], [.036, .05], [.034, .05], [.02, .006], [0, .006]], M.seramik, [2.86, t + .02, -4.44], { seg: 26 }); S(u, .055, .05, .006, M.seramik, [2.86, t + .021, -4.44], { seg: 26 }); L(u, [[0, 0], [.03, 0], [.036, .06], [.016, .1], [.02, .13], [0, .13]], M.lacivert, [2.94, t + .02, -4.68], { seg: 24 }); for (let i = 0; i < 5; i++) Boru(u, [[2.94, t + .14, -4.68], [2.94 + Math.cos(i * 1.3) * .03, t + .24, -4.68 + Math.sin(i * 1.3) * .03], [2.94 + Math.cos(i * 1.3) * .08, t + .31 + (i % 2) * .03, -4.68 + Math.sin(i * 1.3) * .08]], .0022, M.yaprak, { seg: 8, s2: 4 }) }
    },
    calisma() {
      const g = G(u, [-10.45, 0, 6.85]); S(g, .15, .16, .025, M.pirinc, [0, .013, 0], { seg: 40 }); Boru(g, [[0, .02, 0], [0, 1.3, 0], [.06, 1.62, -.05], [.34, 1.74, -.26], [.5, 1.6, -.38]], .011, M.pirinc, { seg: 50 }); L(g, [[.045, .13], [.06, .125], [.15, 0], [.145, 0], [.055, .115]], M.pirinc, [.5, 1.46, -.38], { seg: 36 }); K(g, .042, isikli('#ffd29a', 3.2), [.5, 1.51, -.38], { golge: false })
      const y = ust(-8.3, 5.3); if (y) { const a = G(u, [-8.3, y, 5.3], .5); for (const s of [-1, 1]) { const p = new THREE.PlaneGeometry(.15, .22, 10, 1), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const t = (q.getX(i) * s + .075) / .15; q.setZ(i, Math.sin(t * P * .9) * .018 + .006) } p.computeVertexNormals(); mk(a, p, M.kagit, [s * .075, .004, 0], { don: [-P / 2, 0, 0], golge: false }) } B(a, .31, .005, .225, M.lacivert, [0, .003, 0]) }
      terlik(u, -8.75, 6.55, 2.4, M.kadife)
    },
    cocuk() {
      const n = 15; Boru(u, Array.from({ length: 9 }, (_, i) => [7.87, 2.5 - Math.sin(i / 8 * P) * .14, 3.9 + i / 8 * 3.7]), .004, M.beyazMat, { seg: 40, s2: 5 })
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, s = new THREE.Shape(); s.moveTo(-.085, 0); s.lineTo(.085, 0); s.lineTo(0, -.19); s.closePath(); mk(u, new THREE.ShapeGeometry(s), [M.bayrak1, M.bayrak2, M.bayrak3, M.bayrak4][i % 4], [7.865, 2.5 - Math.sin(t * P) * .14, 3.9 + t * 3.7], { don: [0, -P / 2, 0], golge: false }) }
      for (let i = 0; i < 6; i++) S(u, .005, .005, .09, [M.kan, M.karamel, M.lacivert, M.yaprak][i % 4], [7.4 + (i * 37 % 9) * .012, .735, 5.62 + i * .022], { don: [P / 2, 0, i * .7], seg: 7 })
    },
    banyo2() {
      const y = ust(-1.55, 7.02) || .58; B(u, .17, .018, .84, M.ceviz, [-1.5, y + .012, 7.35], { r: .006 }); mum(u, -1.5, y + .021, 7.14, .07, .03); kitap(u, -1.5, y + .021, 7.42, .2, .11, .018, .16, M.keten)
      for (const [x, z, h] of [[-3.55, 7.62, .2], [-3.42, 7.5, .13], [-3.6, 7.46, .08]]) mum(u, x, 0, z, h, .04)
    },
    banyo1() { for (const [x, h] of [[8.98, .12], [8.86, .08]]) mum(u, x, .42, -7.6, h, .032) },
    balkon() {
      const y = ust(-6.02, -6.72); if (y > .5) for (const [x, z] of [[-6.02, -6.72], [-6.38, -7.06]]) { S(u, .03, .025, .11, M.cam, [x, y + .055, z], { seg: 20 }); S(u, .026, .022, .075, ozel('#e9b44c', .1, 0, { transparent: true, opacity: .75 }), [x, y + .042, z], { seg: 20, golge: false }) }
    },
    koridor() {
      const g = G(u, [7.5, 0, 2.66]); S(g, .1, .085, .46, M.pirinc, [0, .23, 0], { seg: 30, acik: 1 }); S(g, .085, .085, .01, M.pirincKoyu, [0, .01, 0]); for (const [x, m, d] of [[-.03, M.lacivert, .1], [.035, M.kan, -.12]]) { const s = G(g, [x, .02, 0]); s.rotation.z = d; L(s, [[0, .02], [.012, .06], [.03, .5], [.026, .56], [.006, .62], [.006, .7], [0, .7]], m, [0, 0, 0], { seg: 10 }); H(s, .035, .007, M.ceviz, [.035, .72, 0], { yay: P, seg: 18, s2: 6 }) }
    }
  }
  A[o]?.()
}
