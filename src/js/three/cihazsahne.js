// Cihaz ekranı: seçilen eşya sahneden kopup ekranın önüne gelir, döndürülebilir ve durumuna göre canlanır
import { THREE, birlestir, derleyipYap, programlarHazir, kartBitsin } from './lib3.js'
import { YAPI } from './esyalar.js'
import { CIHAZ } from '../core/devices.js'
import { durum, genel } from '../core/store.js'
import { Isleme } from './isleme.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import gsap from 'gsap'
// Eşyanın en iyi göründüğü açı [yatay, dikey] ve yakınlık
const ACI = {
  isik: [0.4, -0.35],
  perde: [0.3, 0.05],
  tente: [0.5, -0.2],
  duman: [0.4, -0.75],
  fan: [0.4, -0.8],
  ocak: [0.35, 0.75],
  tarti: [0.4, 0.7],
  satranc: [0.6, 0.55],
  meyve: [0.5, 0.6],
  sizinti: [0.5, 0.6],
  robot: [0.6, 0.45],
  yatak: [0.75, 0.35],
  kuvet: [0.6, 0.5],
  oyuncak: [0.6, 0.45],
  sulama: [0.5, 0.3],
  musluk: [0.6, 0.35],
  masa: [0.7, 0.25],
  dolap: [0.12, 0.05],
  hareket: [0.4, -0.1],
  kamera: [0.6, -0.15],
  gunes: [0.6, 0.2],
  yastik: [0.35, 0.2]
}
const YAKIN = { fan: 1.35, dolap: 0.92, perde: 0.95, tente: 0.8, kitaplik: 0.95 }
export class CihazSahne {
  constructor(kap) {
    this.kap = kap
    const t = (this.tuval = document.createElement('canvas'))
    t.className = 'cs-tuval'
    kap.prepend(t)
    const r = (this.r = new THREE.WebGLRenderer({
      canvas: t,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance'
    }))
    r.toneMapping = THREE.NoToneMapping
    this.isl = new Isleme(r, true)
    {
      const u = this.isl.u
      u.uOrtme.value = 0.85
      u.uTasma.value = 0.32
      u.uPoz.value = 1.12
      u.uDoy.value = 1.12
    }
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    this.s = new THREE.Scene()
    this.k = new THREE.PerspectiveCamera(30, 1, 0.01, 60)
    const p = new THREE.PMREMGenerator(r),
      oda = new RoomEnvironment()
    this.ortam = derleyipYap(r, () => [p.fromScene(oda, 0.04)]).then(([h]) => {
      this.s.environment = h.texture
      oda.dispose()
      p.dispose()
    })
    const a = (this.ana = new THREE.DirectionalLight('#fff0da', 2.6))
    a.castShadow = true
    a.shadow.mapSize.setScalar(1024)
    a.shadow.bias = -0.0006
    const b = (this.arka = new THREE.DirectionalLight('#8fb4ff', 1.1))
    b.position.set(-3, 2, -3)
    this.s.add(a, a.target, b)
    this.golge = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.28, depthWrite: false })
    )
    this.golge.receiveShadow = true
    this.s.add(this.golge)
    this.kok = new THREE.Group()
    this.s.add(this.kok)
    this.yaw = this.pit = 0
    this.yawH = this.pitH = 0
    this.z = 1
    this.isaret = new Map()
    this.vur = new THREE.Raycaster()
    t.addEventListener('pointerdown', e => {
      this.isaret.set(e.pointerId, [e.clientX, e.clientY])
      t.setPointerCapture(e.pointerId)
      this.bas = [e.clientX, e.clientY]
      this.oto = false
    })
    t.addEventListener('pointermove', e => {
      const o = this.isaret.get(e.pointerId)
      if (!o) return
      if (this.isaret.size === 2) {
        const l = [...this.isaret.values()],
          d0 = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1])
        this.isaret.set(e.pointerId, [e.clientX, e.clientY])
        const q = [...this.isaret.values()],
          d1 = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1])
        this.zoom(d0 / d1)
        return
      }
      this.yawH += (e.clientX - o[0]) * 0.009
      this.pitH = Math.max(-1.1, Math.min(1.35, this.pitH + (e.clientY - o[1]) * 0.007))
      this.isaret.set(e.pointerId, [e.clientX, e.clientY])
    })
    const bitir = e => {
      this.isaret.delete(e.pointerId)
      if (e.type === 'pointerup' && this.bas && Math.hypot(e.clientX - this.bas[0], e.clientY - this.bas[1]) < 6)
        this.tik(e)
    }
    t.addEventListener('pointerup', bitir)
    t.addEventListener('pointercancel', bitir)
    t.addEventListener(
      'wheel',
      e => {
        e.preventDefault()
        this.zoom(Math.exp(e.deltaY * 0.0012))
      },
      { passive: false }
    )
    new ResizeObserver(() => this.boyut()).observe(kap)
  }
  zoom(k) {
    this.z = Math.max(0.45, Math.min(1.7, this.z * k))
  }
  tik(e) {
    if (!this.c.askilar || !this.tikla) return
    const r = this.tuval.getBoundingClientRect()
    this.vur.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      this.k
    )
    const v = this.vur.intersectObjects(
      this.c.askilar.map(a => a.a),
      true
    )[0]
    let n = v?.object
    while (n && n.userData.kiyafet === undefined) n = n.parent
    this.tikla(n ? n.userData.kiyafet : null)
  }
  boyut() {
    const w = this.kap.clientWidth || 1,
      h = this.kap.clientHeight || 1
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.r.setSize(w, h, false)
    this.isl.boyut(this.tuval.width, this.tuval.height)
    this.k.aspect = w / h
    this.k.updateProjectionMatrix()
  }
  // kaynak: cihazın ana ekrandaki yeri (uçuş oradan başlar)
  async ac(id, kaynak) {
    this.temizle()
    this.id = id
    const c = CIHAZ[id],
      y = YAPI[c.yapi](c, true)
    this.c = y
    const g = y.g
    await Promise.all([y.y, this.ortam])
    if (this.c !== y) return // bu sırada kapandı ya da başka cihaz açıldı
    birlestir(g)
    for (let i = 0; i < 90; i++) y.tik(durum[id], i * 0.033, 0.033, durum)
    const k = new THREE.Box3()
    g.updateMatrixWorld(true)
    g.traverse(n => {
      if (n.isMesh && n.visible && n.geometry.attributes.position && !n.material.isShaderMaterial) {
        n.geometry.computeBoundingBox()
        k.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld))
      }
    })
    const b = k.getSize(new THREE.Vector3()),
      m = k.getCenter(new THREE.Vector3())
    g.position.sub(m)
    this.kok.add(g)
    const R = (this.R = Math.max(b.x, b.y, b.z * 0.9) / 2)
    this.b = b
    const [a, p] = ACI[c.yapi] || [0.5, 0.16]
    this.yawH = a
    this.pitH = p
    this.yaw = a - 1.7
    this.pit = p
    this.z = YAKIN[c.yapi] || (c.tip === 'fener' ? 1.4 : 1)
    this.zz = this.z
    this.oto = !['dolap', 'kitaplik', 'perde', 'tente', 'tv'].includes(c.yapi)
    this.golge.position.y = -b.y / 2 - 0.002
    this.golge.scale.set(R * 14, 1, R * 14)
    this.golge.visible = ![
      'isik',
      'perde',
      'tv',
      'klima',
      'termostat',
      'duman',
      'fan',
      'cerceve',
      'tente',
      'kamera',
      'zil',
      'hareket',
      'alarmpanel',
      'sensor',
      'priz',
      'havluluk',
      'foto',
      'ayna',
      'bebekkamera',
      'somine',
      'soundbar'
    ].includes(c.yapi)
    const l = this.ana.shadow.camera
    Object.assign(l, { left: -R * 2.2, right: R * 2.2, top: R * 2.2, bottom: -R * 2.2, near: 0.01, far: R * 12 })
    l.updateProjectionMatrix()
    this.ana.position.set(R * 2.2, R * 4, R * 3)
    this.ana.shadow.normalBias = R * 0.012
    this.boyut()
    // Malzemeler arkada derlenir, ilk kare kartta bitince cihaz uçmaya başlar: ekran açılırken sayfa donmaz
    this.isl.derle()
    this.isl.hazirla()
    this.r.compile(this.s, this.k)
    this.r.setRenderTarget(null)
    await programlarHazir(this.r)
    if (this.c !== y) return
    const r = this.kap.getBoundingClientRect()
    this.uc = {
      k: 0,
      x: kaynak ? ((kaynak.x - r.left) / r.width) * 2 - 1 : 0,
      y: kaynak ? 1 - ((kaynak.y - r.top) / r.height) * 2 : -0.4,
      s: kaynak ? Math.max(0.08, Math.min(0.8, kaynak.boy / r.height)) : 0.3
    }
    this.son = 0
    this.t = 0
    this.kare(performance.now())
    await kartBitsin(this.r)
    if (this.c !== y) return
    gsap.to(this.uc, { k: 1, duration: 1.25, ease: 'power3.out' })
    this.r.setAnimationLoop(z => this.kare(z))
  }
  kare(z) {
    if (document.hidden) return
    const dt = Math.min(0.05, this.son ? (z - this.son) / 1000 : 0.016)
    this.son = z
    this.t += dt
    const k = this.k,
      u = this.uc,
      h = 1 - Math.exp(-7 * dt)
    if (this.oto) this.yawH += dt * 0.14
    this.c.tik(durum[this.id], this.t, dt, durum)
    this.yaw += (this.yawH - this.yaw) * h
    this.pit += (this.pitH - this.pit) * h
    this.zz += (this.z - this.zz) * h
    const f = (k.fov * Math.PI) / 360,
      d = ((this.R * 1.32) / Math.tan(f)) * Math.max(1, (this.b.x > this.b.y ? 1.05 : 0.72) / k.aspect) * this.zz
    k.position
      .set(Math.sin(this.yaw) * Math.cos(this.pit), Math.sin(this.pit), Math.cos(this.yaw) * Math.cos(this.pit))
      .multiplyScalar(d)
    k.lookAt(0, 0, 0)
    // Uçuş: ekrandaki ilk yerinden merkeze ve tam boya
    const e = u.k,
      o = u.s + (1 - u.s) * e
    k.clearViewOffset()
    k.updateProjectionMatrix()
    const P = k.projectionMatrix
    P.elements[0] *= o
    P.elements[5] *= o
    P.elements[8] = -u.x * (1 - e)
    P.elements[9] = -u.y * (1 - e)
    k.projectionMatrixInverse.copy(P).invert()
    k.updateMatrixWorld()
    const g = genel.gece
    this.s.environmentIntensity = THREE.MathUtils.lerp(this.s.environmentIntensity, g ? 0.3 : 0.62, 0.05)
    this.ana.intensity = THREE.MathUtils.lerp(this.ana.intensity, g ? 1.1 : 2.5, 0.05)
    this.golge.material.opacity = 0.34 * e
    this.isl.mO.uniforms.uR.value = this.R * 0.32
    this.isl.ciz(this.s, k)
  }
  kapat() {
    this.r.setAnimationLoop(null)
    this.temizle()
    this.id = null
    this.r.clear()
  }
  temizle() {
    this.kok.clear()
    this.c = null
  }
  // Ürün kartları için saydam zeminli kare (betikler kullanır)
  async cek(id) {
    await this.ac(id)
    this.uc.k = 1
    gsap.killTweensOf(this.uc)
    this.yaw = this.yawH
    this.oto = false
    this.r.setAnimationLoop(null)
    for (let i = 0; i < 40; i++) this.kare(i * 33)
    return true
  }
}
