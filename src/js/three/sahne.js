// Evin 3D motoru: dış dünya + daire + kamera. Ana sayfa, enerji ve uygulama sayfası ortak kullanır.
import { THREE, yonetici, mobil, ORTAK, nefes, araVer, kartBitsin, programlarHazir, golgeMalzemesi } from './lib3.js'
import { Dunya, U } from './dunya.js'
import { Daire } from './daire.js'
import { Isleme } from './isleme.js'
import { ODALAR, CIHAZLAR } from '../core/devices.js'
import { genel, durum, dinle } from '../core/store.js'
import gsap from 'gsap'
const V = (...a) => new THREE.Vector3(...a),
  P = Math.PI
const kis = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Bir odadan görülebilen komşular: gerisi çizilmez
const KOMSU = {
  salon: ['mutfak', 'balkon', 'koridor', 'calisma'],
  mutfak: ['salon', 'balkon', 'koridor'],
  yatak: ['banyo1', 'koridor'],
  banyo1: ['yatak'],
  cocuk: ['koridor', 'yatak'],
  calisma: ['koridor', 'salon'],
  banyo2: ['koridor', 'mutfak'],
  balkon: ['salon', 'mutfak'],
  koridor: ['salon', 'mutfak', 'calisma', 'banyo2', 'yatak', 'cocuk']
}
const SINIR = 0.28 // daire hazır olana kadar kamera kulenin yanında bekler
const DENEME = 2 // ilk çizimi denenen nesnelerin katmanı; 1 numara dokunma kutularının
// Uygulamadaki plan görselini çeken kamera (scripts/plan-uret.mjs ile aynı sayılar)
const PLAN_KAM = { aci: 15, egim: 0.32, uzak: 28.4 / 2 / Math.tan((7.5 * P) / 180) / (1800 / 1240), oran: 1800 / 1240 }
// Görseller ekran kartına gitmeden önce arka planda çözülür. Safari'de çevrilmiş bitmap güvenilir değil, orada tarayıcı çözer
const bitmapVar = 'createImageBitmap' in window && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent)
export class Ev {
  constructor(tuval, { kus = false } = {}) {
    this.tuval = tuval
    this.sadeceKus = kus
    this.p = kus ? 1 : 0
    this.ph = this.p
    this.oda = null
    this.gecisK = null
    this.fareX = 0
    this.fareY = 0
    this.zaman = 0
    this.calisir = false
    this.yavas = false
    this.sonraki = []
    this.derlenen = new Set()
    this.denenen = new Set()
    this.q = this.qh = 0
    const r = (this.cizici = new THREE.WebGLRenderer({
      canvas: tuval,
      antialias: false,
      powerPreference: 'high-performance'
    }))
    this.isl = new Isleme(r)
    r.debug.checkShaderErrors = import.meta.env.DEV
    r.toneMapping = THREE.NoToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.shadowMap.autoUpdate = false
    this.sahne = new THREE.Scene()
    this.kam = new THREE.PerspectiveCamera(45, 1, 0.5, 9000)
    this.dunya = new Dunya(this.sahne, r)
    this.daire = new Daire(this.sahne)
    this.kalite = Math.min(devicePixelRatio, 1.5)
    this.enKalite = this.kalite
    this.dtl = []
    this.yaw = this.pitch = this.yawH = this.pitchH = 0
    this.goz = V()
    this.gozH = V()
    this.vur = new THREE.Raycaster()
    this.vur.layers.set(1)
    this.vurK = new THREE.Raycaster()
    this.dunya.ayarla({ gece: genel.gece, hava: genel.hava }, true)
    dinle(t => {
      if (t === 'genel') this.dunya.ayarla({ gece: genel.gece, hava: genel.hava })
      this.kirli = true
      this.sondaKirli = performance.now() + 700
    })
    new ResizeObserver(() => this.boyut()).observe(tuval.parentElement)
    this.boyut()
    const b = () => this.ayar()
    document.addEventListener('visibilitychange', b)
    new IntersectionObserver(
      l => {
        this.ekranda = l.at(-1).isIntersecting
        b()
      },
      { rootMargin: '60px' }
    ).observe(tuval)
  }
  boyut() {
    const e = this.tuval.parentElement,
      w = e.clientWidth || 1,
      h = e.clientHeight || 1
    this.w = w
    this.h = h
    this.en = w / h
    this.cizici.setPixelRatio(this.kalite)
    this.cizici.setSize(w, h, false)
    this.isl.boyut(this.tuval.width, this.tuval.height)
    this.kam.aspect = this.en
    // Kuş bakışı: dar ekranda daire dikey durur, mesafe ekrana sığacak kadar açılır
    const dik = (this.dik = this.en < 0.95),
      f = (36 * P) / 360,
      eni = dik ? 18.5 : 26.5,
      boyu = dik ? 27.5 : this.sadeceKus ? 20 : 21.5,
      u = Math.max(boyu / 2 / Math.tan(f), eni / 2 / Math.tan(f) / this.en)
    const a = dik ? 0.16 : 0.37
    this.kusPoz = dik ? V(u * Math.sin(a), u * Math.cos(a), 0) : V(0, u * Math.cos(a) + 1.5, u * Math.sin(a))
    this.kusBak = dik ? V(-0.2, 0, 0) : V(0, 0, 0.35)
    this.yolKur()
    this.kirli = true
    if (!this.calisir && this.hazir) this.ciz()
  }
  // Kaydırma kamerası: CatmullRom eğrisi dağlardan dairenin üstüne taşır
  yolKur() {
    const dar = this.en < 0.95,
      g = dar ? 1.45 : 1,
      k = this.kusPoz
    this.yol = new THREE.CatmullRomCurve3(
      [
        dar ? V(54, -71, 295) : V(28, -71, 203),
        V(22 * g, -58, 138 * g),
        V(-38, -30, 96 * g),
        V(-52, -8, 52),
        V(-24, 6, 37),
        V(14, 13, 34),
        k.clone().lerp(V(8, 20, 24), 0.45),
        k.clone()
      ],
      false,
      'centripetal'
    )
    this.bak = new THREE.CatmullRomCurve3(
      [
        V(0, dar ? -7 : -14, 0),
        V(0, -18, 0),
        V(0, -12, 0),
        V(0, -2, 0),
        V(0, 1.2, 0),
        V(0, 1, 0),
        this.kusBak.clone().lerp(V(0, 1, 0), 0.4),
        this.kusBak.clone()
      ],
      false,
      'centripetal'
    )
  }
  async yukle(ilerle) {
    let a = 0,
      b = 0
    const bil = () => ilerle?.(a * 0.3 + b * 0.7)
    await this.yukleDis(q => {
      a = q
      bil()
    })
    await this.yukleIc(q => {
      b = q
      bil()
    })
  }
  // Dokular ekran kartına parça parça gider, ekran donmaz
  async isit() {
    const dokular = new Set(),
      ekle = t => {
        if (t?.isTexture && t.image && !t.isRenderTargetTexture && !this.gonderilen.has(t)) dokular.add(t)
      }
    this.gonderilen ??= new Set()
    this.sahne.traverse(n => {
      for (const m of [].concat(n.material || [])) {
        Object.values(m).forEach(ekle)
        Object.values(m.uniforms || {}).forEach(u => ekle(u.value))
      }
    })
    for (const t of dokular) {
      this.gonderilen.add(t)
      await this.dokuGonder(t)
      await araVer()
    }
  }
  async dokuGonder(t) {
    const resim = t.source.data
    if (!(resim instanceof HTMLImageElement)) return this.cizici.initTexture(t)
    if (!bitmapVar) {
      await resim.decode().catch(() => {})
      return this.cizici.initTexture(t)
    }
    const cevir = t.flipY,
      bitmap = await fetch(resim.src, { cache: 'force-cache' })
        .then(y => y.blob())
        .then(b =>
          createImageBitmap(b, {
            imageOrientation: cevir ? 'flipY' : 'none',
            premultiplyAlpha: 'none',
            colorSpaceConversion: 'none'
          })
        )
        .catch(() => null)
    if (!bitmap) return this.cizici.initTexture(t)
    t.source.data = bitmap
    t.flipY = false
    this.cizici.initTexture(t)
    t.source.data = resim
    t.flipY = cevir
    bitmap.close()
  }
  // Kamera q konumundaymış gibi bir iş yapar, sonra eski hâle döner; görünen kare değişmez
  konumda(q, is) {
    const eski = [this.ph, this.p]
    this.ph = this.p = q
    this.gorunum(true)
    is()
    this.cizici.setRenderTarget(null)
    ;[this.ph, this.p] = eski
    this.gorunum(true)
  }
  // Shader'ları parça parça derler; her malzeme, kullanıldığı nesne türü başına bir kez derlenir. Kart tarayıcının
  // kendi çizimini de aynı sırada derler: sayfa görünürken sıraya en çok beş program konur, kaydırma takılmaz
  async derle(q) {
    const parcalar = [],
      sira = this.sadeceKus || q ? 5 : Infinity,
      dolu = () => this.cizici.info.programs.filter(p => !p.isReady()).length >= sira
    this.sahne.traverse(n => {
      if (!n.material) return
      if (n.castShadow && !n.material.alphaTest) n.customDepthMaterial ??= golgeMalzemesi(n)
      for (const m of [].concat(n.material)) {
        const tur = [m.id, n.isInstancedMesh, !!n.instanceColor, Object.keys(n.geometry.attributes)].join()
        if (this.derlenen.has(tur)) continue
        this.derlenen.add(tur)
        parcalar.push(n)
      }
    })
    this.isl.derle()
    while (parcalar.length) {
      const bas = performance.now()
      this.konumda(q, () => {
        this.isl.hazirla()
        do this.cizici.compile(parcalar.shift(), this.kam, this.sahne)
        while (parcalar.length && performance.now() - bas < 9 && !dolu())
      })
      await nefes()
      while (dolu()) await new Promise(r => setTimeout(r, 8))
    }
    await programlarHazir(this.cizici)
    await this.dene(q)
  }
  // Kart, bir malzemeyi ilk çizdiğinde son bir derleme daha yapar. Her türden birer nesne görünmeyen küçük bir hedefe
  // önceden çizilir, aralarda kart beklenir: ilk gerçek karede sayfa donmaz
  async dene(q) {
    const nesneler = []
    this.konumda(q, () =>
      this.sahne.traverseVisible(n => {
        if (n.isLight) n.layers.enable(DENEME)
        else if (n.material && n.geometry) nesneler.push(n)
      })
    )
    for (const n of nesneler) {
      const m = [].concat(n.material).map(m => [this.cizici.properties.get(m).currentProgram?.id, m.blending]),
        tur = [m, Object.keys(n.geometry.attributes), n.castShadow].join()
      if (this.denenen.has(tur)) continue
      this.denenen.add(tur)
      this.konumda(q, () => this.kucukCiz(n))
      await kartBitsin(this.cizici)
    }
  }
  // Yalnızca verilen nesneyi ve gölgesini küçük hedefe çizer
  kucukCiz(nesne) {
    const golge = this.dunya.gunes.shadow,
      { map, mapSize } = golge,
      kesim = nesne.frustumCulled
    golge.map = this.kucukGolge || null
    golge.mapSize = new THREE.Vector2(16, 16)
    nesne.layers.enable(DENEME)
    nesne.frustumCulled = false
    this.kam.layers.set(DENEME)
    this.cizici.shadowMap.needsUpdate = true
    this.cizici.setRenderTarget(this.isl.kucuk)
    this.cizici.render(this.sahne, this.kam)
    this.kam.layers.set(0)
    nesne.layers.disable(DENEME)
    nesne.frustumCulled = kesim
    this.kucukGolge = golge.map
    Object.assign(golge, { map, mapSize })
  }
  // 1. aşama: kule, şehir ve deniz. Sayfa bununla açılır
  async yukleDis(ilerle) {
    let en = 0
    yonetici.onProgress = (_, a, b) => {
      const v = (a / Math.max(b, 6)) * 0.9
      if (v > en) ilerle?.((en = v))
    }
    const bitti = new Promise(r => (yonetici.onLoad = r))
    yonetici.itemStart('dunya')
    await Promise.all([this.dunya.kur().then(() => yonetici.itemEnd('dunya')), this.dunya.ortamHazir, bitti])
    yonetici.onLoad = yonetici.onProgress = undefined
    this.dunya.isikla()
    this.dunya.yonle()
    await this.isit()
    await this.derle(0)
    this.ph = this.p
    if (!this.sadeceKus) {
      this.ph = Math.min(this.ph, SINIR)
      this.gorunum(true)
      this.poz(0)
      this.ciz()
    }
    this.hazir = true
    this.ekranda ??= true
    this.ayar()
    ilerle?.(1)
  }
  // 2. aşama: daire. Modeller hemen iner, odalar "bekle" bitince arka planda kurulur
  async yukleIc(ilerle, bekle) {
    let en = 0
    const bil = v => {
      if (v > en) {
        this.icOran = en = v
        ilerle?.(v)
      }
    }
    await this.daire.indir(q => bil(q * 0.6))
    await bekle
    await this.daire.kur(v => bil(0.6 + v * 0.3))
    this.disAyir()
    await this.isit()
    bil(0.93)
    for (let i = 0; i < 60; i++) {
      this.daire.guncelle(0.05, i * 0.05)
      await araVer()
    }
    this.icHazir = true
    for (const q of this.sadeceKus ? [1] : [0.5, 1]) {
      await this.derle(q)
      bil(q === 1 ? 0.99 : 0.96)
    }
    this.dtl = []
    this.gorunum(true)
    bil(1)
    if (!this.calisir) {
      this.poz(0)
      this.ciz()
    }
  }
  ayar() {
    const c = this.hazir && this.ekranda && !document.hidden && !this.durdur
    if (c === this.calisir) return
    this.calisir = c
    this.son = 0
    if (c) this.cizici.setAnimationLoop(t => this.kare(t))
    else this.cizici.setAnimationLoop(null)
  }
  kare(t) {
    // Cihaz ekranı açıkken arka plan ağır ağır yenilenir. Kuş bakışında kimse bir şeye dokunmuyorsa saniyede 20 kare yeter
    const durgun =
      this.q === this.qh &&
      !this.oda &&
      !this.gecisK &&
      this.ph > 0.985 &&
      Math.abs(this.p - this.ph) < 0.001 &&
      !this.vurguOda &&
      !this.vurguSonuyor &&
      this.dunya.evre === this.dunya.hedef.gece
    if (t - this.son < (this.yavas ? 110 : durgun ? 46 : 0)) return
    const ham = this.son ? t - this.son : 16
    this.son = t
    const dt = Math.min(0.05, ham / 1000)
    this.zaman += dt
    if (!this.yavas && !this.donuk && !durgun) this.uyarla(ham)
    this.poz(dt)
    this.gorunum()
    this.dunya.guncelle(dt, this.kam)
    this.goruntu(dt)
    if (this.icte && !this.gecisK && this.sondaKirli && t > this.sondaKirli) this.sonda(this.oda)
    const ic = this.daire.kok.visible
    if (ic) this.daire.guncelle(dt, this.zaman, this.oda && !this.gecisK ? o => this.gorur.has(o) : undefined)
    // Seçilen oda aydınlanır, gerisi kararır. Işık bir odadan ötekine kayarak geçer
    {
      const k = ORTAK.uKis,
        q = ORTAK.uSecili.value,
        o = !this.oda && ic ? this.vurguOda : null,
        h = 1 - Math.exp(-7 * dt)
      if (o) {
        const [a, b, c, e] = ODALAR[o].kutu,
          g = k.value < 0.02 ? 1 : 1 - Math.exp(-13 * dt)
        q.x += (a - q.x) * g
        q.y += (b - q.y) * g
        q.z += (c - q.z) * g
        q.w += (e - q.w) * g
      }
      k.value = this.oda ? k.value * (1 - h) : k.value + ((o ? 1 : 0) - k.value) * h
      if (k.value < 0.004) k.value = 0
      this.vurguSonuyor = k.value > 0
    }
    this.ciz()
    for (const f of this.sonraki) f(dt, this.zaman)
  }
  ciz() {
    if (this.daire.golgeKirli || this.dunya.degisti || this.kirli) {
      const t = performance.now()
      if (this.kirli || t - (this.gs || 0) > (this.oda ? 70 : 260)) {
        this.gs = t
        this.cizici.shadowMap.needsUpdate = true
        this.daire.golgeKirli = this.dunya.degisti = this.kirli = false
      }
    }
    this.isl.ciz(this.sahne, this.kam)
  }
  // Görüntü ayarları bulunduğumuz yere göre akar: dışarısı, kuş bakışı, oda içi ve cihaz ekranı
  goruntu(dt) {
    const i = this.isl,
      u = i.u,
      p = this.ph,
      ic = this.icte ? 1 : 0,
      kus = kis(0.82, 0.97, p) * (this.gecisK ? 1 - kis(0.2, 0.7, this.gecisK.k) : this.oda ? 0 : 1),
      g = U.uGece.value,
      h = dt ? 1 - Math.exp(-6 * dt) : 1,
      git = (k, v) => {
        u[k].value += (v - u[k].value) * h
      }
    git('uOrtme', ic ? 0.92 : p > 0.5 ? 0.85 : 0.7)
    i.mO.uniforms.uR.value = ic ? 0.55 : THREE.MathUtils.lerp(5, 0.75, kis(0.25, 0.8, p))
    git('uTasma', (ic ? 0.34 : 0.3) + g * 0.34)
    // Göz uyumu: ışığı kapalı odada görüntü biraz açılır, gündüz pencereden gelen ışık odayı doldurur
    const lamba = ic && durum['isik-' + this.oda],
      los = lamba ? Math.max(0, 0.7 - (lamba.on ? lamba.bri / 100 : 0)) / 0.7 : 0
    git('uPoz', ic ? 1.28 - g * 0.1 + los * (0.72 - g * 0.1) : 1.02 + kus * 0.1)
    git('uVin', ic ? 0.5 : 0.34)
    git('uDoy', ic ? 1.13 : 1.17)
    const cih = this.yavas && this.oda
    git('uBulan', cih ? 1 : i.duzey > 1 ? kus : 0)
    u.uOdak.value = cih ? 0.35 : this.kam.position.length() * 1.28
  }
  // Işık sondası: odanın ortasından her yöne çekim yapılır. Oda sekmiş ışığını ve yansımalarını buradan alır
  sonda(o) {
    const d = this.daire,
      w = this.dunya,
      r = this.cizici,
      [a, b, c, e] = ODALAR[o].kutu,
      yer = V((a + b) / 2, 1.5, (c + e) / 2),
      eski = this.sondaT,
      on = w.icOrtam
    const kok = {
      t: d.tavan.visible,
      c: d.cati.visible,
      k: w.kubbe.position.clone(),
      u: w.uzak.map(n => n.visible),
      o: Object.fromEntries(Object.entries(d.odaKok).map(([k, n]) => [k, n.visible]))
    }
    w.icOrtam = null
    w.isikla()
    d.tavan.visible = d.cati.visible = true
    w.kubbe.position.copy(yer)
    w.uzak.forEach(n => {
      n.visible = true
    })
    for (const k in d.odaKok) d.odaKok[k].visible = k === o || KOMSU[o].includes(k)
    const cam = ORTAK.uOdaA.value.w
    ORTAK.uOdaA.value.w = 0
    U.uGokK.value = 2.6 - U.uGece.value * 1.2
    r.shadowMap.needsUpdate = true
    if (!this.kup) {
      this.kup = new THREE.CubeCamera(0.08, 9000, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }))
      this.kup.coordinateSystem = r.coordinateSystem
      this.kup.updateCoordinateSystem()
    }
    this.kup.position.copy(yer)
    this.kup.updateMatrixWorld()
    this.isl.kupCek(this.sahne, this.kup)
    this.sondaT = w.pm.fromCubemap(this.kup.renderTarget.texture)
    U.uGokK.value = 1
    ORTAK.uOdaA.value.w = cam
    d.tavan.visible = kok.t
    d.cati.visible = kok.c
    w.kubbe.position.copy(kok.k)
    w.uzak.forEach((n, i) => {
      n.visible = kok.u[i]
    })
    for (const k in kok.o) d.odaKok[k].visible = kok.o[k]
    this.sondaOda = o
    this.sondaT2 = performance.now()
    this.sondaKirli = 0
    this.kirli = true
    w.icOrtam = on && { doku: this.sondaT.texture, guc: this.sondaGucu() }
    w.isikla()
    eski?.dispose()
  }
  sondaGucu() {
    return 1.15 - U.uGece.value * 0.37
  }
  // Pencereden görünen dış dünyanın malzemeleri: dairenin kullanmadıkları
  disAyir() {
    const ic = new Set(),
      dis = new Set(),
      gez = (n, k) =>
        n.traverse(m => {
          for (const q of [].concat(m.material || [])) if (q.isMeshStandardMaterial) k.add(q)
        })
    gez(this.daire.kok, ic)
    gez(this.sahne, dis)
    this.dunya.disM = [...dis].filter(m => !ic.has(m))
    this.dunya.isikla()
  }
  ortam(ic) {
    // oda içinde sondaya, dışarıda gökyüzüne geçer
    const w = this.dunya,
      k = this.oda && ODALAR[this.oda].kutu
    if (ic && this.sondaT && this.sondaOda === this.oda) {
      Object.assign(ORTAK.uOdaA.value, { x: k[0], y: 0, z: k[2], w: 1 })
      Object.assign(ORTAK.uOdaB.value, { x: k[1], y: 3, z: k[3] })
      w.icOrtam = { doku: this.sondaT.texture, guc: this.sondaGucu() }
    } else {
      ORTAK.uOdaA.value.w = 0
      w.icOrtam = null
    }
    w.isikla()
  }
  // Uyarlanır kalite: kare süresi uzarsa önce çözünürlük, sonra örtme ve kenar yumuşatma düşer
  uyarla(ms) {
    if (ms > 250) return
    this.dtl.push(ms)
    if (this.dtl.length < 24) return
    const s = [...this.dtl].sort((a, b) => a - b)[12],
      en = mobil ? 0.8 : 0.85
    this.dtl = []
    if (s > 21) {
      this.iyi = 0
      if (this.kalite > en) this.kalite = Math.max(en, this.kalite * 0.8)
      else if (this.isl.duzey > 0) {
        this.isl.duzey--
        this.isl.w = 0
      } else return
      this.boyut()
    } else if (s < 12 && this.kalite < this.enKalite && (this.iyi = (this.iyi || 0) + 1) > 16) {
      this.kalite = Math.min(this.enKalite, this.kalite * 1.12)
      this.iyi = 0
      this.boyut()
    }
  }
  gorunum(zorla) {
    const p = this.ph,
      d = this.daire,
      w = this.dunya,
      icte = (this.icte = !!this.oda && this.kam.position.y < 2.98),
      yakin = p > 0.3 && !!this.icHazir
    const imza = [yakin, p > 0.985, p > 0.83, icte, this.oda, !!this.gecisK].join()
    U.uSil.value = kis(0.64, 0.86, p)
    const ki = w.katIsik
    ki.visible = p < 0.43
    ki.material.transparent = true
    ki.material.opacity = 1 - kis(0.31, 0.43, p)
    if (imza === this.imza && !zorla) return
    this.imza = imza
    this.ortam(icte)
    d.kok.visible = yakin
    // Ev görünmezken lambalar kapanmaz, hesaba katılmaz: lamba sayısı değişseydi bütün malzemeler yeniden derlenirdi
    ORTAK.uEvde.value = yakin ? 1 : 0
    w.ustKat.visible = p < 0.87 || false
    if (d.tavan) {
      d.tavan.visible = p < 0.83 || icte
      d.cati.visible = !!icte
    }
    w.uzak.forEach(n => {
      n.visible = p < 0.985 || icte
    })
    const tip = p > 0.6 ? 'ic' : 'dis'
    if (w.golgeTip !== tip) w.golgeAlani(tip)
    this.gorur = new Set(this.oda && icte && !this.gecisK ? [this.oda, ...KOMSU[this.oda]] : Object.keys(ODALAR))
    for (const o in d.odaKok || {}) d.odaKok[o].visible = this.gorur.has(o)
    this.kirli = true
  }
  poz(dt) {
    const k = this.kam
    const hd = this.icHazir ? this.p : Math.min(this.p, SINIR)
    this.ph += (hd - this.ph) * (dt && !this.sakin ? 1 - Math.exp(-4.2 * dt) : 1)
    if (Math.abs(hd - this.ph) < 0.0003) this.ph = hd
    this.qh += (this.q - this.qh) * (dt ? 1 - Math.exp(-7 * dt) : 1)
    if (Math.abs(this.q - this.qh) < 0.0006) this.qh = this.q
    let fov,
      yakin = 0.5
    if (this.oda && !this.gecisK) {
      const h = 1 - Math.exp(-9 * dt)
      this.jiro?.()
      this.yaw += (this.yawH - this.yaw) * h
      this.pitch += (this.pitchH - this.pitch) * h
      this.goz.lerp(this.gozH, 1 - Math.exp(-3.2 * dt))
      k.position.copy(this.goz)
      k.position.y += Math.sin(this.zaman * 1.1) * 0.006
      k.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'))
      fov = this.icFov()
      yakin = 0.05
    } else {
      const t = Math.min(1, this.ph / 0.88),
        u = t < 0.5 ? t : t,
        q = this.yol.getPoint(u),
        b = this.bak.getPoint(u),
        g = 1 - this.ph
      if (this.ph < 0.3) {
        const s = Math.sin(this.zaman * 0.22) * 1.6 * g
        q.x += s + this.fareX * 3 * g
        q.y += Math.cos(this.zaman * 0.17) * 0.8 * g - this.fareY * 2 * g
      } else if (!this.oda) {
        const a = 0.4 * (1 - kis(0.7, 0.95, this.ph))
        q.x += this.fareX * a
        q.z += this.fareY * a
      }
      const m = new THREE.Matrix4().lookAt(
        q,
        b,
        this.dik ? V(-kis(0.55, 0.85, this.ph), 1 - kis(0.55, 0.85, this.ph) + 0.0001, 0).normalize() : V(0, 1, 0)
      )
      this.kq = new THREE.Quaternion().setFromRotationMatrix(m)
      this.kp = q
      fov = THREE.MathUtils.lerp(47, 36, kis(0.1, 0.85, this.ph))
      yakin = this.ph > 0.4 ? 0.6 : 1
      // Ev telefona küçülürken kamera, uygulamadaki planın kamerasına kayar
      if (this.qh > 0 && this.ph > 0.9) {
        const e = kis(0, 1, this.qh),
          c = this.planKam()
        q.lerp(c.yer, e)
        this.kq.slerp(c.yon, e)
        fov = THREE.MathUtils.lerp(fov, c.aci, e)
        yakin = 1
      }
      if (!this.gecisK) {
        k.position.copy(q)
        k.quaternion.copy(this.kq)
      } else {
        const e = this.gecisK.k,
          hp = this.gozH,
          a = this.kp.clone().lerp(hp, kis(0, 1, e))
        a.y = THREE.MathUtils.lerp(this.kp.y, hp.y, 1 - Math.pow(1 - kis(0, 0.97, e), 1.7))
        const he = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitchH, this.yawH, 0, 'YXZ'))
        const xz = kis(0, 0.72, e)
        a.x = THREE.MathUtils.lerp(this.kp.x, hp.x, xz)
        a.z = THREE.MathUtils.lerp(this.kp.z, hp.z, xz)
        k.position.copy(a)
        k.quaternion.copy(this.kq).slerp(he, kis(0.34, 1, e))
        fov = THREE.MathUtils.lerp(36, this.icFov(), kis(0.2, 1, e))
        yakin = e > 0.5 ? 0.05 : 0.6
      }
    }
    if (this.yak) fov *= 1 - this.yak * 0.25
    k.fov = fov
    k.near = yakin
    k.updateProjectionMatrix()
    k.updateMatrixWorld()
  }
  planKam() {
    if (this.pk?.en === this.en) return this.pk
    const { aci, egim, uzak, oran } = PLAN_KAM,
      yer = V(0, uzak * Math.cos(egim), uzak * Math.sin(egim) - 0.35),
      yon = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(yer, V(0, 0, -0.35), V(0, 1, 0)))
    return (this.pk = {
      en: this.en,
      yer,
      yon,
      aci: (2 * Math.atan(Math.tan(((aci / 2) * P) / 180) * Math.max(1, oran / this.en)) * 180) / P
    })
  }
  // Plan görselinin tuvalde kapladığı dikdörtgen: iki oda köşesi izdüşürülür, yüzdelerden geri hesaplanır
  planKutu(PLAN) {
    const c = this.planKam(),
      k = new THREE.PerspectiveCamera(c.aci, this.en, 1, 400)
    k.position.copy(c.yer)
    k.quaternion.copy(c.yon)
    k.updateMatrixWorld()
    const iz = (x, z) => {
      const q = V(x, 2.95, z).project(k)
      return [((q.x + 1) / 2) * this.w, ((1 - q.y) / 2) * this.h]
    }
    const [a, b] = [ODALAR.balkon.kutu, ODALAR.cocuk.kutu],
      p = iz(a[0], a[2]),
      r = iz(b[1], b[3]),
      [u] = PLAN.balkon,
      w = PLAN.cocuk[2]
    const gen = ((r[0] - p[0]) / (w[0] - u[0])) * 100,
      boy = ((r[1] - p[1]) / (w[1] - u[1])) * 100
    return { x: p[0] - (u[0] / 100) * gen, y: p[1] - (u[1] / 100) * boy, w: gen, h: boy }
  }
  icFov() {
    return this.en < 0.95 ? 80 : 66
  }
  // Kuş bakışından odaya iniş
  async odayaGir(o) {
    if (this.gecisK) return
    const [x, z, bx, bz] = ODALAR[o].bas,
      y = 1.65
    this.vurguOda = null
    if (this.oda) {
      // odadan odaya: kapıdan geçer gibi kısa kararma
      this.oda = o
      this.gozH.set(x, y, z)
      this.goz.copy(this.gozH)
      this.yawH = this.yaw = Math.atan2(x - bx, z - bz)
      this.pitchH = this.pitch = -0.12
      this.poz(0)
      this.sonda(o)
      this.imza = ''
      return
    }
    this.oda = o
    this.gozH.set(x, y, z)
    this.goz.copy(this.gozH)
    this.yawH = this.yaw = Math.atan2(x - bx, z - bz)
    this.pitchH = this.pitch = -0.12
    this.sonda(o)
    this.gecisK = { k: 0 }
    await gsap.to(this.gecisK, { k: 1, duration: this.hizli ? 0.01 : 1.9, ease: 'power2.inOut' })
    this.gecisK = null
    this.imza = ''
  }
  async kusaDon() {
    if (!this.oda || this.gecisK) return
    this.gozH.copy(this.goz)
    this.yawH = this.yaw
    this.pitchH = this.pitch
    this.gecisK = { k: 1 }
    this.imza = ''
    await gsap.to(this.gecisK, { k: 0, duration: this.hizli ? 0.01 : 1.7, ease: 'power2.inOut' })
    this.gecisK = null
    this.oda = null
    this.imza = ''
  }
  cevir(dx, dy) {
    const h = (((this.icFov() / this.h) * P) / 180) * 1.25
    this.yawH += dx * h
    this.pitchH = Math.max(-1.15, Math.min(1.05, this.pitchH + dy * h))
  }
  // Eşyaların içinden geçmemek için hedefin üstünden aşağı ışın atılır
  bosMu(x, z) {
    const [a, b, c, d] = ODALAR[this.oda].kutu,
      m = 0.42
    if (x < a + m || x > b - m || z < c + m || z > d - m) return false
    this.vurK.set(V(x, 1.5, z), V(0, -1, 0))
    this.vurK.far = 1.4
    return !this.vurK.intersectObject(this.daire.odaKok[this.oda], true).some(v => v.object.visible && v.point.y > 0.14)
  }
  yuru(ileri, yan) {
    const s = 0.5,
      dx = (-Math.sin(this.yawH) * ileri + Math.cos(this.yawH) * yan) * s,
      dz = (-Math.cos(this.yawH) * ileri - Math.sin(this.yawH) * yan) * s
    for (const [a, b] of [
      [dx, dz],
      [dx, 0],
      [0, dz]
    ])
      if ((a || b) && this.bosMu(this.gozH.x + a, this.gozH.z + b)) {
        this.gozH.x += a
        this.gozH.z += b
        return true
      }
    return false
  }
  isin(x, y) {
    const r = this.tuval.getBoundingClientRect()
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2)
  }
  odaBul(x, y) {
    this.vur.setFromCamera(this.isin(x, y), this.kam)
    const h = this.vur.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -0.6), V())
    if (!h) return null
    for (const o in ODALAR) {
      const [a, b, c, d] = ODALAR[o].kutu
      if (h.x >= a && h.x <= b && h.z >= c && h.z <= d) return o
    }
    return null
  }
  zeminBul(x, y) {
    this.vur.setFromCamera(this.isin(x, y), this.kam)
    return this.vur.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V())
  }
  cihazBul(x, y) {
    this.vur.setFromCamera(this.isin(x, y), this.kam)
    const d = this.daire.cihaz.dolap
    if (this.oda === 'yatak' && durum.dolap.acik) {
      this.vurK.setFromCamera(this.isin(x, y), this.kam)
      this.vurK.far = 12
      const v = this.vurK.intersectObjects(
        d.askilar.map(a => a.a),
        true
      )[0]
      if (v) {
        let n = v.object
        while (n && n.userData.kiyafet === undefined) n = n.parent
        if (n) return { id: 'dolap', kiyafet: n.userData.kiyafet }
      }
    }
    const v = this.vur.intersectObjects(this.daire.vurucu.filter(n => n.userData.oda === this.oda))
    if (!v.length) return null
    // Büyük kutuların (perde, dolap) önündeki küçük cihaz öncelikli
    const hac = n => {
      const g = n.geometry.parameters
      return g.width * g.height * g.depth
    }
    return {
      id: v
        .slice(0, 4)
        .sort((a, b) => hac(a.object) * (1 + a.distance * 0.1) - hac(b.object) * (1 + b.distance * 0.1))[0].object
        .userData.cihaz
    }
  }
  ekranaYansit(v) {
    const q = v.clone().project(this.kam)
    return {
      x: ((q.x + 1) / 2) * this.w,
      y: ((1 - q.y) / 2) * this.h,
      on: q.z < 1 && Math.abs(q.x) < 1.02 && Math.abs(q.y) < 1.02
    }
  }
  yok() {
    this.durdur = true
    this.ayar()
    this.cizici.dispose()
  }
}
export { THREE, CIHAZLAR }
