// Daire: duvarlar, kemerler, zeminler, mobilyalar, cihazlar ve oda ışıkları
import { modelYukle, THREE, M, G, DG, B, S, K, H, L, X, D2, Boru, mk, model, birlestir, ISIKLAR, tuval, isikli, yaklas, mobil, kemerSekli, nefes, araVer } from './lib3.js'
import { YAPI } from './esyalar.js'
import { hali, ayrinti } from './ayrinti.js'
import { ESYALAR, CIHAZ, ODALAR } from '../core/devices.js'
import { durum, genel } from '../core/store.js'
const MODELLER = ['ClassicNightstand_01', 'Ottoman_01', 'bar_chair_round_01', 'brass_vase_01', 'brass_vase_03', 'carrot_cake', 'carved_wooden_elephant', 'ceramic_vase_01', 'ceramic_vase_02', 'ceramic_vase_03', 'croissant', 'dining_chair_02', 'food_apple_01', 'food_avocado_01', 'horse_head', 'lemon', 'marble_bust_01', 'mid_century_lounge_chair', 'modern_arm_chair_01', 'modern_ceiling_lamp_01', 'modern_coffee_table_02', 'modern_wooden_cabinet', 'ornate_mirror_01', 'outdoor_table_chair_set_01', 'planter_box_01', 'potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'rubber_duck_toy', 'side_table_01', 'tea_set_01', 'throw_pillows_01', 'wicker_basket_01', 'wooden_bowl_01']
const P = Math.PI, SAG = P / 2, SOL = -P / 2, YUK = 3
// Duvar: yerden başlayan kemerli geçişler ve denizlikli kemerli pencereler
function duvar(u, x0, z0, x1, z1, mat, { t = .16, gecis = [], pencere = [], cerceve = true } = {}) {
  const W = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), g = G(u, [x0, 0, z0], a), s = new THREE.Shape(); s.moveTo(0, 0)
  for (const [p, w, h] of [...gecis].sort((a, b) => a[0] - b[0])) { const r = w / 2; s.lineTo(p - r, 0); s.lineTo(p - r, h - r); s.absarc(p, h - r, r, P, 0, true); s.lineTo(p + r, 0) }
  s.lineTo(W, 0); s.lineTo(W, YUK); s.lineTo(0, YUK); s.closePath()
  for (const [p, w, h, y] of pencere) { const r = w / 2, k = new THREE.Path(); k.moveTo(p - r, y); k.lineTo(p - r, h - r); k.absarc(p, h - r, r, P, 0, true); k.lineTo(p + r, y); k.closePath(); s.holes.push(k) }
  X(g, s, t, mat, [0, 0, -t / 2], { cs: 28 })
  const yol = (p, w, h, y) => { const r = w / 2, n = [[p - r, y, 0]]; for (let i = 0; i <= 20; i++) { const q = P - i / 20 * P; n.push([p + Math.cos(q) * r, h - r + Math.sin(q) * r, 0]) } n.push([p + r, y, 0]); return n }
  for (const [p, w, h] of gecis) if (cerceve) for (const z of [-1, 1]) Boru(g, yol(p, w, h, 0).map(n => [n[0], n[1], z * (t / 2 + .004)]), .016, M.pirinc, { seg: 60, s2: 6 })
  for (const [p, w, h, y] of pencere) { const r = w / 2, c = new THREE.Shape(); c.moveTo(p - r, y); c.lineTo(p - r, h - r); c.absarc(p, h - r, r, P, 0, true); c.lineTo(p + r, y); c.closePath(); mk(g, new THREE.ShapeGeometry(c, 28), M.cam, [0, 0, 0], { golge: false }); Boru(g, yol(p, w, h, y), .022, M.pirincKoyu, { seg: 60, s2: 6 }); for (const q of [-.17, .17]) B(g, .026, h - y - r * .07, .03, M.pirincKoyu, [p + q * w, (h + y) / 2 - r * .03, 0]); B(g, w, .026, .03, M.pirincKoyu, [p, h - r, 0]); B(g, w + .2, .05, t + .14, M.mermerMat, [p, y - .025, 0], { r: .01 }) }
  if (t < .2) { let b = 0; for (const [p, w] of [...gecis, [W + 99, 198]].sort((a, b) => a[0] - b[0])) { const e = Math.min(W, p - w / 2); if (e - b > .05) for (const z of [-1, 1]) B(g, e - b, .12, .018, M.mermerMat, [(e + b) / 2, .06, z * (t / 2 + .008)]); b = p + w / 2 } }
  return g
}
// Yivli Roma sütunu (iç mekân)
function sutun(u, x, z, r = .16, h = YUK) { const s = new THREE.Shape(), n = 18; for (let i = 0; i <= n * 6; i++) { const a = i / (n * 6) * 2 * P, q = r * (1 - .08 * Math.abs(Math.sin(a * n / 2))); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } const g = G(u, [x, 0, z]); X(g, s, h - .5, M.mermerMat, [0, h - .28, 0], { don: [P / 2, 0, 0] }); B(g, r * 2.9, .08, r * 2.9, M.mermerMat, [0, .04, 0]); H(g, r * 1.12, .045, M.mermerMat, [0, .12, 0], { don: [P / 2, 0, 0] }); H(g, r * .98, .02, M.pirinc, [0, .2, 0], { don: [P / 2, 0, 0] }); L(g, [[0, 0], [r, 0], [r * 1.1, .05], [r * 1.35, .16], [0, .16]], M.mermerMat, [0, h - .28, 0]); B(g, r * 2.9, .1, r * 2.9, M.mermerMat, [0, h - .05, 0]); return g }
const tablo = (u, yer, don, w, h, ciz) => { const g = G(u, yer, don); B(g, w + .07, h + .07, .03, M.pirincKoyu, [0, 0, .015]); B(g, w + .02, h + .02, .01, M.beyazMat, [0, 0, .028]); D2(g, w * .8, h * .8, new THREE.MeshStandardMaterial({ map: tuval(384, Math.round(384 * h / w), ciz), roughness: .8 }), [0, 0, .034], { uv: 1 }) }
const kemerResim = (z, r) => (c, w, h) => { c.fillStyle = z; c.fillRect(0, 0, w, h); r.forEach((k, i) => { const q = w * (.42 - i * .085); c.fillStyle = k; c.beginPath(); c.arc(w / 2, h * .5, q, P, 0); c.lineTo(w / 2 + q, h * .92); c.lineTo(w / 2 - q, h * .92); c.fill() }) }

export class Daire {
  constructor(sahne) {
    this.kok = G(sahne); this.kok.visible = false; this.cihaz = {}; this.vurucu = []; this.hazirOda = new Set(); this.golgeKirli = true
    this.isik = Object.fromEntries(ISIKLAR.map(i => { const l = new THREE.PointLight('#ffd9a8', 0, 0, 2); sahne.add(l); return [i, l] }))
    for (const o in ODALAR) { const k = ODALAR[o].kutu; this.isik[o].position.set((k[0] + k[1]) / 2, o === 'balkon' ? 2.2 : 2.35, (k[2] + k[3]) / 2) }
    this.isik.salon.position.set(-8.4, 2.3, -2.2); this.isik.tv.position.set(-11, 1.6, -2.2); this.isik.somine.position.set(-11.2, .6, -2.2); this.isik.basucu.position.set(.6, 1.15, -5.8); this.isik.gecelamba.position.set(.6, .9, 5.5); this.isik.masalamba.position.set(-4.85, 1.1, 4.85); this.isik.makyaj.position.set(7.1, 1.2, -.25); this.isik.lobi.position.set(8.95, 2.35, 2.35)
  }
  async mimari() {
    const u = this.mim = G(this.kok), zem = (x0, x1, z0, z1, m) => B(u, x1 - x0, .04, z1 - z0, m, [(x0 + x1) / 2, -.02, (z0 + z1) / 2], { golge: false })
    zem(-12, -4, -5.5, 1, M.mermer); zem(-4, 0, -5.5, 1, M.mermer); zem(-12, 8, 1, 3, M.mermer); zem(0, 8, -8, 1, M.parke); zem(0, 8, 3, 8, M.parke); zem(-12, -4, 3, 8, M.parke); zem(8, 12, -8, -1.5, M.lacivertMermer); zem(-4, 0, 3, 8, M.mermerMat); zem(-12, 0, -8, -5.5, M.traverten); zem(8, 12, -1.5, 4.4, M.mermer); zem(8, 12, 4.4, 8, M.mermerMat)
    // Koridorda lacivert mermer bordür ve madalyon
    for (const z of [1.28, 2.72]) B(u, 19.6, .004, .1, M.lacivertMermer, [-2, .002, z], { golge: false }); for (const x of [-10, -6, -2, 2, 6]) { const q = B(u, .5, .004, .5, M.lacivertMermer, [x, .003, 2], { golge: false, don: [0, P / 4, 0] }) }
    for (const [w, x, z, d] of [[7.4, -8, -2.25, 0], [5.9, -8, -2.25, 1]]) for (const s of [-1, 1]) d ? B(u, .06, .004, 5.9, M.pirinc, [x + s * 3.7, .002, z], { golge: false }) : B(u, 7.4, .004, .06, M.pirinc, [x, .002, z + s * 2.95], { golge: false })
    const si = M.siva, tr = M.traverten, pn = p => [p, 3.1, 2.75, .32]
    await araVer()
    // Dış duvarlar
    duvar(u, -12, 8, -4, 8, tr, { t: .3, pencere: [pn(2), pn(6)] }); duvar(u, -4, 8, 0, 8, tr, { t: .3, pencere: [[2, 1.5, 2.6, 1.3]] }); duvar(u, 0, 8, 8, 8, tr, { t: .3, pencere: [pn(2), pn(6)] }); duvar(u, 8, 8, 12, 8, tr, { t: .3 })
    await araVer()
    duvar(u, 0, -8, 8, -8, tr, { t: .3, pencere: [pn(2), pn(6)] }); duvar(u, 8, -8, 12, -8, tr, { t: .3, pencere: [pn(2)] }); duvar(u, 12, -8, 12, -1.5, tr, { t: .3, pencere: [[2, 2.6, 2.7, .9]] }); duvar(u, 12, -1.5, 12, 8, tr, { t: .3 }); duvar(u, -12, -5.5, -12, 8, tr, { t: .3 })
    await araVer()
    duvar(u, -12, -5.5, -4, -5.5, tr, { gecis: [[2, 3.1, 2.75], [6, 3.1, 2.75]], cerceve: true }); duvar(u, -4, -5.5, 0, -5.5, tr, { pencere: [[2, 2.4, 2.7, 1]] })
    // Salon-balkon arası cam kapılar (bir kanat açık)
    for (const [x, w] of [[-10.75, 1.5], [-9.2, 1.45], [-6.75, 1.5]]) { B(u, w, 2.2, .012, M.cam, [x, 1.1, -5.5]); for (const s of [-1, 1]) B(u, .03, 2.2, .04, M.pirincKoyu, [x + s * w / 2, 1.1, -5.5]) }
    await araVer()
    // İç duvarlar
    duvar(u, -12, 1, -4, 1, si, { gecis: [[2, 2.5, 2.7], [6, 2.5, 2.7]] }); duvar(u, -4, 1, 0, 1, si, { gecis: [[1.7, 1.7, 2.6]] }); duvar(u, 0, 1, 8, 1, si, { gecis: [[4, 1.15, 2.4]] }); duvar(u, -4, -5.5, -4, 1, si, { gecis: [[3.3, 2.4, 2.65]] })
    await araVer()
    duvar(u, 0, -8, 0, 1, M.sivaKahve); duvar(u, 8, -8, 8, 1, si, { gecis: [[1.7, 1, 2.35]] }); duvar(u, 8, -1.5, 12, -1.5, M.traverten); duvar(u, 8, 1, 8, 3, si); duvar(u, 8, 3, 8, 8, si)
    await araVer()
    duvar(u, -12, 3, -4, 3, si, { gecis: [[6, 1.5, 2.5]] }); duvar(u, -4, 3, 0, 3, si, { gecis: [[2, 1, 2.35]] }); duvar(u, 0, 3, 8, 3, si, { gecis: [[4, 1.15, 2.4]] }); duvar(u, -4, 3, -4, 8, M.sivaKoyu); duvar(u, 0, 3, 0, 8, M.sivaAcik)
    await araVer()
    // Kat holü: iki asansör kabini, merdiven ve giriş kapısının önü
    { this.katHolu(u)
      B(u, .5, .02, 3.7, M.lacivertMermer, [9.72, .003, 2.35], { golge: false }); hali(u, 8.95, 2, 1.1, 1.5, 'krem'); B(u, .42, .06, 1.5, M.ceviz, [8.42, .45, -.4], { r: .02 }); for (const z of [-.98, .18]) B(u, .34, .42, .05, M.pirinc, [8.42, .22, z])
      B(u, 3.7, 2.96, .14, si, [9.95, 1.48, 4.5]); B(u, 2.35, 1, .06, M.cam, [10, 1.9, 6.16]); B(u, 2.45, .045, .05, M.pirinc, [10, 2.42, 6.16], { r: .015 })
      for (let i = 0; i < 9; i++) { B(u, .29, .05, 1.42, M.mermer, [8.82 + i * .27, .165 * (i + 1) - .025, 5.38], { r: .012 }); B(u, .27, .165 * (i + 1) - .05, 1.38, M.traverten, [8.84 + i * .27, (.165 * (i + 1) - .05) / 2, 5.38]); B(u, .29, .05, 1.42, M.mermer, [10.98 - i * .27, 1.5 + .165 * (i + 1) - .025, 6.98], { r: .012 }); B(u, .27, .12, 1.38, M.traverten, [10.98 - i * .27, 1.5 + .165 * (i + 1) - .11, 6.98]) } B(u, .72, .1, 3.1, M.mermer, [11.5, 1.46, 6.17]); for (let i = 0; i < 9; i++) B(u, .2, .012, .03, M.pirinc, [8.82 + i * .27, .165 * (i + 1) + .004, 4.86], { golge: false }) }
    await araVer()
    // Balkon arkadı, korkuluk
    for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-2, 0); s.lineTo(-1.62, 0); s.lineTo(-1.62, 1.1); s.absarc(0, 1.1, 1.62, P, 0, true); s.lineTo(1.62, 0); s.lineTo(2, 0); s.lineTo(2, 3); s.lineTo(-2, 3); s.closePath(); X(u, s, .3, tr, [-10 + i * 4, 0, -8.15], { cs: 28 }); B(u, 3.2, .95, .014, M.cam, [-10 + i * 4, .5, -8]); B(u, 3.24, .04, .06, M.pirinc, [-10 + i * 4, 1, -8], { r: .015 }) }
    await araVer()
    duvar(u, -12, -8, -12, -5.5, tr, { t: .3, pencere: [[1.25, 1.5, 2.5, 1]] })
    for (const [x, z] of [[-8, .72], [-4.35, .72], [-11.6, .72], [-8, -5.2]]) sutun(u, x, z)
    await araVer()
    // Batı ucunda niş
    const n = G(u, [-11.84, 0, 2], SAG), ns = new THREE.Shape(); ns.moveTo(-.55, .0); ns.lineTo(-.55, 1.9); ns.absarc(0, 1.9, .55, P, 0, true); ns.lineTo(.55, 0); ns.closePath(); X(n, ns, .02, M.sivaKoyu, [0, 0, 0], { cs: 28 }); const nl = isikli('#ffd29a', 1.4); Boru(n, [[-.55, 0, .03], [-.55, 1.9, .03], [-.39, 2.29, .03], [0, 2.45, .03], [.39, 2.29, .03], [.55, 1.9, .03], [.55, 0, .03]], .012, nl, { seg: 80, s2: 6 })
    birlestir(u)
    // Tavan yalnızca içeriden görünür (yüzü aşağı bakar)
    const t = this.tavan = G(this.kok); for (const o in ODALAR) { const [a, b, c, d] = ODALAR[o].kutu; mk(t, new THREE.PlaneGeometry(b - a, d - c), M.siva, [(a + b) / 2, YUK - .002, (c + d) / 2], { don: [P / 2, 0, 0], golge: false }); if (o !== 'balkon') { const q = .34, l = isikli('#ffdfb4', .55); this.gizli ??= {}; this.gizli[o] = l; for (const s of [-1, 1]) { B(t, b - a - .4, .06, .05, M.beyazMat, [(a + b) / 2, YUK - .05, (c + d) / 2 + s * ((d - c) / 2 - q)], { golge: false }); B(t, .05, .06, d - c - .4, M.beyazMat, [(a + b) / 2 + s * ((b - a) / 2 - q), YUK - .05, (c + d) / 2], { golge: false }); B(t, b - a - .7, .012, .02, l, [(a + b) / 2, YUK - .035, (c + d) / 2 + s * ((d - c) / 2 - q + .06)], { golge: false }) } } } mk(t, new THREE.PlaneGeometry(4, 9.5), M.siva, [10, YUK - .002, 3.25], { don: [P / 2, 0, 0], golge: false }); birlestir(t)
    // Birinci şahısta güneşi kesen görünmez çatı
    this.cati = new THREE.Mesh(new THREE.BoxGeometry(24, .1, 13.5), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.cati.position.set(0, 3.12, 1.25); const c2 = new THREE.Mesh(new THREE.BoxGeometry(12, .1, 2.5), this.cati.material); c2.position.set(6, 0, -8); this.cati.add(c2); this.cati.traverse(m => { m.castShadow = true }); this.cati.visible = false; this.kok.add(this.cati)
  }
  mobilya = {
    salon: u => { hali(u, -9.7, -2.2, 4.4, 4, 'krem'); B(u, .3, .05, 2.6, M.mermerMat, [-11.72, .92, -2.2], { r: .01 }); B(u, .03, 3, 3.6, M.lacivertMermer, [-11.838, 1.5, -2.2]); for (const z of [-4.02, -.38]) B(u, .07, 3, .05, M.pirinc, [-11.82, 1.5, z])
      
      // Modüler bukle koltuk ve oval ceviz yemek masası (bizim tasarım)
      const k = G(u, [-8.1, 0, -2.2], SOL); B(k, 2.7, .12, .98, M.ceviz, [0, .12, 0], { r: .02 }); for (const x of [-.66, .66]) { B(k, 1.3, .24, .8, M.bukle, [x, .31, .08], { r: .09, seg: 5 }); B(k, 1.28, .46, .24, M.bukle, [x, .6, -.36], { r: .1, seg: 5, don: [-.12, 0, 0] }) } for (const x of [-1.42, 1.42]) B(k, .24, .42, .98, M.bukle, [x, .39, 0], { r: .1, seg: 5 })
      const ms = new THREE.Shape(); ms.absellipse(0, 0, .62, 1.2, 0, 2 * P); X(u, ms, .035, M.ceviz, [-5.75, .76, -2.2], { don: [-P / 2, 0, 0], pah: .008, cs: 48 }); for (const z of [-2.75, -1.65]) { S(u, .05, .05, .7, M.pirinc, [-5.75, .39, z]); S(u, .26, .28, .03, M.pirinc, [-5.75, .015, z], { seg: 40 }) }
      return [model(u, 'modern_coffee_table_02', [-9.95, 0, -2.2]), model(u, 'modern_arm_chair_01', [-10, 0, -4.5], .15), model(u, 'modern_arm_chair_01', [-9.8, 0, .02], P - .15), model(u, 'side_table_01', [-8.1, 0, -.35], SOL), model(u, 'side_table_01', [-8.1, 0, -4.1], SOL), model(u, 'ceramic_vase_01', [-8.1, .55, -4.1]), ...[[-6.65, -2.8, SAG], [-6.65, -1.6, SAG], [-4.85, -2.8, SOL], [-4.85, -1.6, SOL]].map(([x, z, d]) => model(u, 'dining_chair_02', [x, 0, z], d)), B(u, .5, .005, 1.62, M.keten, [-5.75, .8055, -2.2], { golge: false }), ...[-.19, .19].map(x => B(u, .018, .006, 1.62, M.lacivert, [-5.75 + x, .8055, -2.2], { golge: false })), model(u, 'tea_set_01', [-5.75, .808, -2.2], SAG, .9), model(u, 'modern_ceiling_lamp_01', [-5.75, 2.05, -2.2]), model(u, 'potted_plant_01', [-4.75, 0, .3], 1, 1.2), model(u, 'ceramic_vase_02', [-11.7, .945, -3.25]), model(u, 'ceramic_vase_03', [-11.7, .945, -1.15]), model(u, 'potted_plant_02', [-11.3, 0, .15], 0, 1.1)] },
    mutfak: u => { const x = -.39; for (const [z, w] of [[-1.07, 3.88]]) { B(u, .6, .78, w, M.ceviz, [x, .48, z]); B(u, .54, .1, w, M.siyah, [x + .02, .05, z]) } B(u, .66, .03, 4.5, M.mermer, [x, .9, -1.37], { r: .006 }); B(u, .02, .64, 4.5, M.lacivertMermer, [-.09, 1.235, -1.37]); for (let i = 0; i < 7; i++) { B(u, .012, .72, .004, M.siyah, [-.693, .5, -2.7 + i * .55]); B(u, .02, .012, .3, M.pirinc, [-.705, .8, -2.72 + i * .55 + .27], { r: .005 }) } B(u, .34, .7, 1.1, M.ceviz, [-.25, 1.9, .28], { r: .004 }); B(u, .3, .03, 1.06, isikli('#ffe2b8', 1.1), [-.26, 1.535, .28], { golge: false }); B(u, .96, .86, 2.1, M.lacivertMermer, [-2, .45, -1.75]); B(u, 1.12, .05, 2.3, M.mermer, [-2, .915, -1.75], { r: .012 }); B(u, .012, .03, 2.1, M.pirinc, [-2.486, .85, -1.75])
      return [...[-2.45, -1.75, -1.05].map(z => model(u, 'bar_chair_round_01', [-2.78, 0, z], SAG)), model(u, 'croissant', [-1.8, .96, -1.2], 1), model(u, 'croissant', [-1.92, .96, -1.06], 2.4), B(u, .36, .015, .22, M.ceviz, [-1.86, .948, -1.13], { r: .006 }), model(u, 'potted_plant_04', [-.3, .92, .78]), model(u, 'ceramic_vase_03', [-.28, .92, -1.85], 0, .8), model(u, 'brass_vase_01', [-3.6, 0, -5.05], 0, 1)] },
    yatak: u => { hali(u, 2.6, -4.6, 3.8, 3.4, 'kemer'); B(u, .04, 2.9, 3.6, M.ceviz, [.1, 1.5, -4.6]); for (let i = 0; i < 13; i++) B(u, .025, 2.9, .05, M.ceviz, [.13, 1.5, -6.3 + i * .283]); tablo(u, [1.25, 1.75, .9], P, 1.2, .8, kemerResim('#dccbb0', ['#a9713d', '#f0e4cd', '#1f3a5f', '#c99a64']))
      return [model(u, 'ClassicNightstand_01', [.36, 0, -6], SAG), model(u, 'ClassicNightstand_01', [.36, 0, -3.2], SAG), model(u, 'Ottoman_01', [2.9, 0, -4.6], SAG, 1.1), model(u, 'modern_wooden_cabinet', [1.35, 0, .62], P), model(u, 'mid_century_lounge_chair', [5.75, 0, -6.6], -.6), model(u, 'side_table_01', [4.85, 0, -7.2]), model(u, 'ceramic_vase_02', [4.85, .55, -7.2]), model(u, 'potted_plant_02', [.75, 0, -7.3], 0, 1.2), model(u, 'ceramic_vase_01', [2.2, .68, .68]), hali(u, 5.75, -6.4, 2.2, 2.2, 'gunes', 1), model(u, 'potted_plant_01', [7.3, 0, -7.3], 0, 1.05)] },
    banyo1: u => { B(u, 3.2, .42, .5, M.mermer, [10, .21, -7.55], { r: .01 }); for (let i = 0; i < 3; i++) B(u, .42, .06, .28, i % 2 ? M.havlu : M.keten, [9.3, .46 + i * .062, -7.55], { r: .028, seg: 4 }); hali(u, 10, -2.75, 1.4, .7, 'paspas'); return [model(u, 'potted_plant_02', [11.3, 0, -6.6], 0, 1.1), model(u, 'brass_vase_01', [8.5, 0, -7.45], 0, .9), model(u, 'ceramic_vase_03', [10.6, .42, -7.55]), model(u, 'ceramic_vase_02', [10.82, .42, -7.5], 1, .8)] },
    cocuk: u => { hali(u, 4.6, 5.9, 3, 3, 'gece', 1); const b = G(u, [1.15, 0, 6.95]); B(b, 2.05, .2, 1.02, M.beyaz, [0, .22, 0], { r: .03 }); B(b, 1.95, .2, .94, M.beyazMat, [0, .4, 0], { r: .08, seg: 4 }); B(b, 1.35, .1, 1, M.kadife, [.28, .48, 0], { r: .045, seg: 4 }); B(b, .34, .14, .6, M.keten, [-.75, .55, 0], { r: .065, seg: 5 }); for (const z of [-.5, .5]) for (const x of [-1, 1]) B(b, .05, 1.75, .05, M.ceviz, [x, .875, z]); for (const x of [-1, 1]) { for (const s of [-1, 1]) B(b, .05, .72, .05, M.ceviz, [x, 1.98, s * .25], { don: [s * -.78, 0, 0] }) } B(b, 2.05, .05, .05, M.ceviz, [0, 2.23, 0]); for (const z of [-.5, .5]) B(b, 2, .05, .05, M.ceviz, [0, 1.75, z]); for (let i = 0; i < 9; i++) K(b, .022, isikli('#ffd9a0', 1.6), [-.9 + i * .225, 1.71 - Math.sin(i / 8 * P) * .09, -.5], { golge: false, seg: 8, seg2: 6 })
      for (let i = 0; i < 3; i++) B(u, .02, .32, .5, [M.karamel, M.beyaz, M.lacivert][i], [7.9, 1.45, 6.2 + i * .56], { r: .01 }); B(u, .3, .9, 1.5, M.beyaz, [7.74, .45, 7.05], { r: .015 }); for (let i = 0; i < 12; i++) B(u, .16, .2 + (i % 4) * .03, .03 + (i % 3) * .01, [M.karamel, M.lacivert, M.kan, M.yaprak, M.beyazMat][i % 5], [7.74, 1.01, 6.45 + i * .05])
      tablo(u, [.1, 1.75, 7], SAG, .6, .6, kemerResim('#f1e7d5', ['#b5472f', '#e2c08e', '#6f9a86', '#1f3a5f'])); return [model(u, 'side_table_01', [.42, 0, 5.45], SAG), model(u, 'potted_plant_04', [7.74, .9, 7.6], 0, 1.2), model(u, 'throw_pillows_01', [3.2, .02, 7.3], 2.6)] },
    calisma: u => { hali(u, -8.7, 5.6, 3.6, 2.6, 'kemer'); B(u, .5, .69, .62, M.ceviz, [-4.4, .345, 7.4], { r: .008 }); const c = G(u, [-5.55, 0, 5.6], SAG); S(c, .03, .03, .4, M.krom, [0, .25, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * P; B(c, .3, .025, .04, M.krom, [Math.cos(a) * .15, .06, Math.sin(a) * .15], { don: [0, -a, 0], r: .01 }); K(c, .028, M.siyah, [Math.cos(a) * .3, .03, Math.sin(a) * .3], { seg: 10, seg2: 8 }) } B(c, .5, .09, .5, M.deri, [0, .48, 0], { r: .04, seg: 4 }); B(c, .48, .62, .08, M.deri, [0, .86, -.25], { r: .036, seg: 4, don: [-.12, 0, 0] }); for (const x of [-.27, .27]) B(c, .05, .03, .34, M.ceviz, [x, .68, -.02], { r: .012 })
      tablo(u, [-10.2, 1.65, 3.1], 0, .8, 1, kemerResim('#1a2c47', ['#c2965a', '#e9dcc3', '#7a3b1e', '#d9b98a'])); tablo(u, [-9.1, 1.65, 3.1], 0, .8, 1, kemerResim('#e9dcc3', ['#1a2c47', '#a9713d', '#f3ead9', '#47618a'])); return [model(u, 'mid_century_lounge_chair', [-9.3, 0, 6.2], 2.3), model(u, 'Ottoman_01', [-8.3, 0, 5.3], .7, .8), model(u, 'side_table_01', [-9.9, 0, 7.2]), model(u, 'ceramic_vase_01', [-9.9, .55, 7.2], 0, .8), model(u, 'potted_plant_01', [-11.1, 0, 7.45], 2, 1)] },
    banyo2: u => { B(u, .62, .04, 1.36, M.mermerMat, [-.37, .88, 4.085], { r: .008 }); for (let i = 0; i < 4; i++) B(u, .28, .055, .38, i % 2 ? M.havlu : M.kadife, [-.35, .93 + i * .057, 3.8], { r: .026, seg: 4 }); hali(u, -2, 6.4, 1.2, .6, 'paspas'); return [model(u, 'potted_plant_04', [-.35, .9, 4.5], 0, 1.2), model(u, 'wicker_basket_01', [-.36, .9, 4.2], SAG, .7)] },
    balkon: u => { hali(u, -6.2, -6.9, 2.6, 1.6, 'kilim'); return [model(u, 'outdoor_table_chair_set_01', [-6.2, 0, -6.9], SAG), model(u, 'planter_box_01', [-8.4, 0, -7.6]), model(u, 'potted_plant_02', [-8.4, .25, -7.6], 0, 1), model(u, 'potted_plant_01', [-11.5, 0, -5.95], 0, 1), model(u, 'potted_plant_02', [-4.2, 0, -7.6], 2, 1.1), model(u, 'brass_vase_01', [-.4, 0, -5.9]), model(u, 'ceramic_vase_01', [-6.2, .86, -6.9], 0, .6)] },
    koridor: u => { hali(u, -1.2, 2, 11, 1.05, 'kosu'); B(u, 1.2, .04, .32, M.mermerMat, [-9, .82, 2.72], { r: .01 }); for (const x of [-9.5, -8.5]) B(u, .04, .8, .26, M.pirinc, [x, .4, 2.74]); tablo(u, [-.95, 1.65, 1.1], 0, .7, .9, kemerResim('#efe3cd', ['#8a5a3a', '#1a2c47', '#e2c08e', '#f7efe0'])); return [S(u, .17, .2, .95, M.traverten, [-11.4, .475, 2], { seg: 40 }), model(u, 'horse_head', [-11.4, .95, 2], SAG, 1.2), model(u, 'ornate_mirror_01', [-9, 1.15, 2.9], P, 1.25), model(u, 'brass_vase_03', [-9.4, .84, 2.72], 0, 1.4), model(u, 'ceramic_vase_02', [-8.65, .84, 2.72]), model(u, 'wicker_basket_01', [4.9, 0, 2.72], 0, 1), model(u, 'potted_plant_01', [11.25, 0, -.7], 2.4, 1.05)] }
  }
  async odaKur(o) {
    const u = G(this.kok); u.userData.oda = o
    for (const c of ESYALAR.filter(c => c.oda === o)) {
      const y = YAPI[c.yapi](c), g = G(u, c.yer, c.don); g.add(y.g); this.cihaz[c.id] = { c, g, ...y }
      if (y.askilar) y.askilar.forEach(a => a.a.traverse(n => { n.userData.kiyafet = a.a.userData.kiyafet }))
      await araVer()
    }
    await nefes(); await Promise.all(this.mobilya[o](u).filter(p => p?.then)); await Promise.all(ESYALAR.filter(c => c.oda === o && this.cihaz[c.id].y).map(c => this.cihaz[c.id].y))
    await nefes()
    { const isin = new THREE.Raycaster(); isin.far = 2.2; u.updateMatrixWorld(true); ayrinti(o, u, (x, z) => { isin.set(new THREE.Vector3(x, 2.2, z), new THREE.Vector3(0, -1, 0)); const v = isin.intersectObject(u, true).find(v => v.point.y < 1.4); return v && v.point.y > .1 ? v.point.y : 0 }) }
    // Temas gölgesi niteliğinde sabit parçaları birleştir; cihazlar kendi içinde birleşir
    for (const c of ESYALAR.filter(c => c.oda === o)) { await araVer(); const d = this.cihaz[c.id]; birlestir(d.g); d.g.userData.dyn = true; d.g.updateWorldMatrix(true, true); const k = new THREE.Box3().setFromObject(d.g), b = k.getSize(new THREE.Vector3()), m = k.getCenter(new THREE.Vector3()), enaz = .22
      if (c.yapi === 'perde') b.set(b.x, b.y, .2); if (c.id === 'oyuncak') { m.set(c.yer[0], .25, c.yer[2]); b.set(.9, .6, .6) } if (c.yapi === 'robot') { b.y = .3 } if (c.yapi === 'dus') b.x = 1.2
      const v = new THREE.Mesh(new THREE.BoxGeometry(Math.max(b.x, enaz), Math.max(b.y, enaz), Math.max(b.z, enaz)), gorunmez); v.position.copy(m); v.userData.cihaz = c.id; v.userData.oda = o; if (CIHAZ[c.id]) { this.kok.add(v); v.layers.set(1); this.vurucu.push(v) } d.kutu = k; d.merkez = m; d.boyut = b }
    await nefes(); birlestir(u); this.odaKok ??= {}; this.odaKok[o] = u; this.hazirOda.add(o); this.golgeKirli = true
  }
  // Modeller önceden iner, odalar sonra kurulur
  async indir(ilerle) { const l = [...MODELLER]; let n = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (l.length) { await modelYukle(l.shift()).catch(() => {}); ilerle?.(++n / MODELLER.length) } })) }
  // Sırayla kurar ki ana iş parçacığı uzun süre kilitlenmesin
  // Kat holü: iki asansör, çevresi lacivert mermer kaplı. Kabinlerin içi yalnızca kuş bakışında görünür
  katHolu(u) {
    const X0 = 10.1 // asansör cephesinin yeri
    // Kapı yüzeyi: fırçalanmış bronz, üstünde evin kemer motifi
    const kapi = tuval(512, 704, (c, w, h) => {
      c.fillStyle = '#a5804e'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 1400; i++) { const a = Math.sin(i * 91.7) * 43758.5, f = a - Math.floor(a), x = (i * 7919) % w; c.fillStyle = f < .5 ? `rgba(60,38,14,${f * .22})` : `rgba(255,235,196,${(f - .5) * .24})`; c.fillRect(x, 0, 1, h) }
      c.strokeStyle = '#5b3f1e'
      for (const [b, kalin] of [[34, 5], [54, 2.5]]) { c.lineWidth = kalin; c.beginPath(); c.moveTo(b, h - b); c.lineTo(b, w / 2); c.arc(w / 2, w / 2, w / 2 - b, Math.PI, 0); c.lineTo(w - b, h - b); c.closePath(); c.stroke() }
      c.fillStyle = '#1c130a'; c.fillRect(w / 2 - 2, 0, 4, h) // iki kanadın birleştiği yer
    })
    const kapiM = new THREE.MeshStandardMaterial({ map: kapi, metalness: .8, roughness: .44 })
    const kat = tuval(128, 56, (c, w, h) => { c.fillStyle = '#0d0f12'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb468'; c.font = '600 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('27', w / 2, h / 2 + 3) })
    const katM = new THREE.MeshBasicMaterial({ map: kat })
    this.kabinIsik ??= isikli('#ffe0b2', 1.2)
    for (const z of [1.3, 3.4]) {
      const g = G(u, [11, 0, z])
      for (const [w, h, d, x, y, zz] of [[1.8, 2.96, .1, 0, 1.48, -.95], [1.8, 2.96, .1, 0, 1.48, .95], [.1, 2.96, 2, .85, 1.48, 0]]) B(g, w, h, d, M.mat, [x, y, zz]) // kuyu duvarları
      B(g, 1.6, .03, 1.74, M.lacivertMermer, [0, .02, 0]); B(g, .02, 2.1, 1.5, M.krom, [.78, 1.2, 0])
      for (const s of [-1, 1]) {
        B(g, 1.5, 2.3, .02, M.ceviz, [0, 1.2, s * .86]); B(g, 1.4, .03, .04, M.pirinc, [0, .95, s * .83], { r: .012 })
        B(g, 1.3, .02, .05, this.kabinIsik, [0, .05, s * .8], { golge: false }); B(g, .14, 2.5, .07, M.pirincKoyu, [-.88, 1.25, s * .92], { r: .008 })
      }
      B(g, .05, 2.34, 1.78, M.pirincKoyu, [-.8, 1.17, 0]); D2(g, 1.78, 2.34, kapiM, [-.828, 1.17, 0], { don: [0, -Math.PI / 2, 0], uv: 1 }) // kapı
      B(g, .14, .16, 1.91, M.pirincKoyu, [-.88, 2.42, 0], { r: .008 }); D2(g, .27, .118, katM, [-.952, 2.42, 0], { don: [0, -Math.PI / 2, 0], uv: 1 }) // kat göstergesi
    }
    // Mermer kaplama: kapıların üstü, arası ve iki yanı
    B(u, .1, .46, 4.18, M.lacivertMermer, [X0, 2.73, 2.34])
    for (const [z, en] of [[.3, .1], [2.35, .2], [4.39, .08]]) B(u, .1, 2.5, en, M.lacivertMermer, [X0, 1.25, z])
    B(u, 1.86, 2.96, .05, M.siva, [11.07, 1.48, .27])
    // Çağrı düğmesi
    B(u, .012, .2, .09, M.pirincKoyu, [X0 - .056, 1.12, 2.35], { r: .005 })
    for (const y of [1.155, 1.085]) S(u, .016, .016, .01, isikli('#ffd9a0', y > 1.1 ? 1.6 : .3), [X0 - .064, y, 2.35], { don: [0, 0, Math.PI / 2], seg: 20, golge: false })
    // Tavandaki gömme ışıklar
    for (const z of [1.3, 3.4]) { S(u, .085, .085, .012, M.pirincKoyu, [9.05, 2.952, z], { seg: 28, golge: false }); S(u, .065, .065, .014, isikli('#fff0d6', 2), [9.05, 2.95, z], { seg: 28, golge: false }) }
  }
  kur(ilerle) { return (this.sozu ??= (async () => { await this.mimari(); await nefes(); const l = Object.keys(ODALAR); for (const o of l) { await this.odaKur(o); ilerle?.(this.hazirOda.size / l.length); await nefes() } })()) }
  guncelle(dt, t, gor) {
    let kirli = false
    for (const id in this.cihaz) { const d = this.cihaz[id]; if (gor && !gor(d.c.oda)) continue; if (d.tik(durum[id], t, dt, durum) === true) kirli = true }
    const m = this.cihaz.masa && this.cihaz.masa.ust?.position.y; if (m) for (const i of ['pc', 'masalamba', 'gurultu']) if (this.cihaz[i]) this.cihaz[i].g.position.y = m - .74
    if (kirli) this.golgeKirli = true
    // Oda ışıkları cihaz durumlarını izler
    const L = (i, c, s) => { const l = this.isik[i]; l.color.lerp(new THREE.Color(c), 1 - Math.exp(-5 * dt)); l.intensity = yaklas(l.intensity, s, dt, 5) }, gun = genel.gece ? 1 : .55
    for (const o in ODALAR) { const s = durum['isik-' + o]; L(o, s.renk, s.on ? s.bri / 100 * (8 + ODALAR[o].m2 * .42) * gun : .0); if (this.gizli?.[o]) { this.gizli[o].emissive.set(s.renk); this.gizli[o].emissiveIntensity = s.on ? .25 + s.bri / 100 * 1.1 : 0 } }
    const d = durum; L('tv', { film: '#ffa860', muzik: '#8fb0ff', belgesel: '#9fc4ea', ev: '#6f93c9' }[d.tv.app], d.tv.on ? (3 + Math.sin(t * 2.7) * .7 + Math.sin(t * 7.1) * .4) * d.tv.bri / 60 : 0); L('somine', '#ff7a2a', d.somine.on ? d.somine.alev / 100 * (11 + Math.sin(t * 9) * 1.6 + Math.sin(t * 23) * 1.1) : 0); L('basucu', d.basucu.renk, d.basucu.on ? d.basucu.bri / 100 * 7 : 0); if (d.alarm.on) L('basucu', '#ffb070', 14); L('gecelamba', d.gecelamba.renk, d.gecelamba.on ? d.gecelamba.bri / 100 * 7 : 0); L('masalamba', d.masalamba.renk, d.masalamba.on ? d.masalamba.bri / 100 * 8 : 0); L('lobi', '#ffe0ba', 17 * gun); L('makyaj', '#fff3e2', d.makyaj.on ? d.makyaj.bri / 100 * 4 : 0)
  }
}
const gorunmez = new THREE.MeshBasicMaterial({ visible: false })
