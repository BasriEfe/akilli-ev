// Maketin fotoğrafları: laptop ve telefon burada 3D kurulur, Photoshop'a ayrı katmanlar hâlinde verilir.
// Işık yüzlerce ayrı yönden örneklenip ortalanır; gölgeler bu yüzden gerçek bir odadaki gibi yumuşaktır.
import * as THREE from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const W = 2400,
  H = 1500
const r = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true })
r.setPixelRatio(1)
r.setSize(W, H, false)
document.body.append(r.domElement)
r.shadowMap.enabled = true
r.shadowMap.type = THREE.PCFShadowMap
r.toneMapping = THREE.NoToneMapping
const pm = new THREE.PMREMGenerator(r),
  ortam = pm.fromEquirectangular(await new HDRLoader().loadAsync('/hdri/gun.hdr')).texture
const doku = async (y, tekrar = 1, renkli = true) => {
  const t = await new THREE.TextureLoader().loadAsync(y)
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping
  t.repeat.set(tekrar, tekrar)
  t.anisotropy = 16
  if (renkli) t.colorSpace = THREE.SRGBColorSpace
  return t
}
const mat = (renk, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color: renk, envMap: ortam, envMapIntensity: 0.3, roughness: 0.5, ...o })

// Köşesi yuvarlak levha: w × h, kalınlık d, kenarı pahlı
function levha(w, h, d, R, pah = 0.06) {
  const s = new THREE.Shape(),
    a = w / 2 - pah,
    b = h / 2 - pah,
    q = Math.max(0.01, R - pah)
  s.moveTo(-a + q, -b)
  s.lineTo(a - q, -b)
  s.absarc(a - q, -b + q, q, -Math.PI / 2, 0)
  s.lineTo(a, b - q)
  s.absarc(a - q, b - q, q, 0, Math.PI / 2)
  s.lineTo(-a + q, b)
  s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI)
  s.lineTo(-a, -b + q)
  s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, d - 2 * pah),
    bevelEnabled: pah > 0,
    bevelThickness: pah,
    bevelSize: pah,
    bevelSegments: 5,
    curveSegments: 24
  })
  g.translate(0, 0, pah)
  return g
}
const kat = (g, m, ust, golge = true) => {
  const k = new THREE.Mesh(g, m)
  k.castShadow = golge
  k.receiveShadow = true
  ust.add(k)
  return k
}

function laptop() {
  const L = new THREE.Group(),
    metal = mat('#c9ccd1', { metalness: 1, roughness: 0.34, envMapIntensity: 1.15 }),
    koyu = mat('#0b0c0e', { roughness: 0.5 }),
    tus = mat('#17181b', { roughness: 0.62, envMapIntensity: 0.5 }),
    G = 32.2,
    D = 22
  // Gövde: yatık levha
  const govde = new THREE.Group()
  govde.rotation.x = -Math.PI / 2
  govde.position.set(0, 0.12, D / 2)
  L.add(govde)
  kat(levha(G, D, 1.05, 1.25, 0.14), metal, govde)
  const u = 1.05
  kat(levha(28.2, 10.9, 0.02, 0.55, 0), koyu, govde, false).position.set(0, 3.7, u)
  const tg = levha(1.62, 1.58, 0.16, 0.26, 0.05),
    t = new THREE.InstancedMesh(tg, tus, 80),
    M = new THREE.Matrix4()
  let n = 0
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 14; x++) {
      M.makeTranslation(-13 + x * 2, 7.75 - y * 1.98 + 0.1, u + 0.02)
      t.setMatrixAt(n++, M)
    }
  t.count = n
  t.receiveShadow = true
  govde.add(t)
  kat(
    levha(13.4, 7.6, 0.015, 0.5, 0),
    mat('#bfc2c7', { metalness: 1, roughness: 0.42, envMapIntensity: 1.05 }),
    govde,
    false
  ).position.set(0, -6.2, u)
  // Ayaklar
  for (const x of [-13, 13])
    for (const z of [-9, 9]) {
      const a = kat(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 24), koyu, govde)
      a.rotation.x = Math.PI / 2
      a.position.set(x, z, -0.05)
    }
  // Kapak: menteşeden 12 derece arkaya yatık
  const kapak = new THREE.Group()
  kapak.position.set(0, 1.0, 0.35)
  kapak.rotation.x = (-12 * Math.PI) / 180
  L.add(kapak)
  const m = kat(new THREE.CylinderGeometry(0.42, 0.42, 26, 24), koyu, L)
  m.rotation.z = Math.PI / 2
  m.position.set(0, 1.02, 0.42)
  const EG = 30.72,
    EY = 19.2,
    KY = EY + 1.5,
    p = kat(levha(G, KY, 0.5, 1.25, 0.1), metal, kapak)
  p.position.set(0, KY / 2 + 0.1, -0.5)
  const cam = kat(
    levha(G - 0.22, KY - 0.22, 0.03, 1.15, 0),
    mat('#050506', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.25 }),
    kapak,
    false
  )
  cam.position.set(0, KY / 2 + 0.1, 0)
  const ekran = new THREE.Mesh(new THREE.PlaneGeometry(EG, EY), new THREE.MeshBasicMaterial({ color: '#000' }))
  ekran.position.set(0, KY / 2 + 0.1, 0.05)
  kapak.add(ekran)
  L.userData = { kapak, ekran, EG, EY }
  return L
}
function telefon() {
  const T = new THREE.Group(),
    metal = mat('#b08a5e', { metalness: 1, roughness: 0.3, envMapIntensity: 1.2 }),
    G = 6.72,
    Y = 14.543,
    R = 1.02,
    K = 0.16
  // 390 × 844'lük ekran: köşe yarıçapı 47 piksel karşılığı
  kat(levha(G + 2 * K + 0.12, Y + 2 * K + 0.12, 0.78, R + K + 0.06, 0.16), metal, T)
  kat(
    levha(G + 2 * K, Y + 2 * K, 0.04, R + K, 0),
    mat('#040405', { roughness: 0.1, clearcoat: 1, envMapIntensity: 0.3 }),
    T,
    false
  ).position.z = 0.77
  for (const [x, y, h] of [
    [-1, 3.6, 1.0],
    [-1, 2.0, 1.0],
    [-1, 5.0, 0.5],
    [1, 2.8, 1.7]
  ]) {
    const b = kat(levha(0.16, h, 0.3, 0.07, 0.03), metal, T)
    b.position.set(x * (G / 2 + K + 0.09), y, 0.24)
  }
  T.userData = { G, Y, R }
  return T
}

// --- Işık: her karede başka yönden gelen tek ışık, sonunda ortalama ---
const top = (i, b) => {
  let f = 1,
    s = 0
  while (i > 0) {
    f /= b
    s += f * (i % b)
    i = Math.floor(i / b)
  }
  return s
}
const TIP = { type: THREE.HalfFloatType, format: THREE.RGBAFormat },
  ham = new THREE.WebGLRenderTarget(W, H, { ...TIP, samples: 4 }),
  birik = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat })
const kare = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
  kareS = new THREE.Scene(),
  kareK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
kareS.add(kare)
const ekle = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, a: { value: 1 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:
    'uniform sampler2D t;uniform float a;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=c*a;}',
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquation: THREE.AddEquation,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneFactor,
  depthTest: false,
  depthWrite: false,
  transparent: true
})
const bas = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, g: { value: 1 } },
  vertexShader: ekle.vertexShader,
  fragmentShader: `uniform sampler2D t;uniform float g;varying vec2 v;
vec3 film(vec3 x){x*=g;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texture2D(t,v);float a=clamp(c.a,0.,1.);vec3 k=a>.0001?c.rgb/a:vec3(0.);k=film(k*.62);k=mix(12.92*k,1.055*pow(max(k,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,k));gl_FragColor=vec4(k*a,a);}`,
  depthTest: false,
  depthWrite: false,
  blending: THREE.NoBlending
})
function cek(sahne, kamera, isik, { n = 160, poz = 1 } = {}) {
  r.setRenderTarget(birik)
  r.setClearColor(0, 0)
  r.clear()
  const jx = kamera.view
  for (let i = 1; i <= n; i++) {
    isik.kur(top(i, 2), top(i, 3), top(i, 5))
    kamera.setViewOffset(W, H, (jx?.offsetX || 0) + top(i, 7) - 0.5, (jx?.offsetY || 0) + top(i, 11) - 0.5, W, H)
    r.setRenderTarget(ham)
    r.setClearColor(0, 0)
    r.clear()
    r.render(sahne, kamera)
    kare.material = ekle
    ekle.uniforms.t.value = ham.texture
    ekle.uniforms.a.value = 1 / n
    r.autoClear = false
    r.setRenderTarget(birik)
    r.render(kareS, kareK)
    r.autoClear = true
  }
  r.setRenderTarget(null)
  r.setClearColor(0, 0)
  r.clear()
  kare.material = bas
  bas.uniforms.t.value = birik.texture
  bas.uniforms.g.value = poz
  r.render(kareS, kareK)
  return r.domElement.toDataURL('image/png')
}
// pencere: yönü ve genişliği belli güneşli açıklık, gerisi bütün tavandan gelen yumuşak ışık
function isikYap(
  sahne,
  {
    yon,
    yukseklik,
    yay = 0.5,
    oran = 0.5,
    guc = 3.2,
    tavan = 1.5,
    alan = 40,
    hedef = [0, 0, 0],
    renk = '#fff0d8',
    tavanRenk = '#eaf2ff'
  }
) {
  const l = new THREE.DirectionalLight('#fff', 1)
  l.castShadow = true
  l.shadow.mapSize.set(2048, 2048)
  Object.assign(l.shadow.camera, { left: -alan, right: alan, top: alan, bottom: -alan, near: 1, far: 400 })
  l.shadow.bias = -0.0006
  l.shadow.normalBias = 0.03
  l.target.position.set(...hedef)
  sahne.add(l, l.target)
  return {
    l,
    kur(a, b, c) {
      let az, el
      if (c < oran) {
        az = yon + (a - 0.5) * yay
        el = yukseklik + (b - 0.5) * yay * 0.7
        l.color.set(renk)
        l.intensity = guc / oran
      } else {
        az = a * Math.PI * 2
        el = Math.asin(Math.sqrt(1 - b * 0.97))
        l.color.set(tavanRenk)
        l.intensity = tavan / (1 - oran)
      }
      l.position.set(
        hedef[0] + Math.cos(el) * Math.sin(az) * 150,
        hedef[1] + Math.sin(el) * 150,
        hedef[2] + Math.cos(el) * Math.cos(az) * 150
      )
    }
  }
}
const yalniz = (sahne, kalan, f) => {
  const e = []
  sahne.traverse(o => {
    if (o.isMesh) {
      e.push([o, o.visible])
      if (
        !kalan.some(k => {
          let x = o
          while (x) {
            if (x === k) return true
            x = x.parent
          }
          return false
        })
      )
        o.visible = false
    }
  })
  const s = f()
  e.forEach(([o, v]) => {
    o.visible = v
  })
  return s
}

// --- 1. Laptop: mermer masa, arkada bulanık salon ---
async function laptopSahne(n) {
  const S = new THREE.Scene(),
    L = laptop(),
    { kapak, ekran, EG, EY } = L.userData
  S.add(L)
  const mt = await doku('/photoshop/doku-mermer-lacivert.webp', 1),
    masa = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 150),
      mat('#ffffff', { map: mt, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 0.35 })
    )
  mt.repeat.set(7, 2.5)
  masa.rotation.x = -Math.PI / 2
  masa.position.z = 10
  masa.receiveShadow = true
  S.add(masa)
  S.updateMatrixWorld(true)
  // Kamera ekrana tam dik bakar: ekran karede kusursuz dikdörtgen kalır. 1440 × 900 tasarım birebir oturur
  const c = ekran.getWorldPosition(new THREE.Vector3()),
    nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(ekran.getWorldQuaternion(new THREE.Quaternion())),
    uz = 78,
    k = new THREE.PerspectiveCamera()
  k.position.copy(c).addScaledVector(nrm, uz)
  k.lookAt(c)
  const oran = 1440 / EG
  k.fov = (2 * Math.atan(H / 2 / oran / uz) * 180) / Math.PI
  k.aspect = W / H
  k.near = 5
  k.far = 900
  k.setViewOffset(W, H, 0, 110, W, H)
  k.updateProjectionMatrix()
  k.updateMatrixWorld()
  const I = isikYap(S, {
    yon: -1.1,
    yukseklik: 0.75,
    yay: 0.55,
    oran: 0.5,
    guc: 2.6,
    tavan: 1.5,
    alan: 34,
    hedef: [0, 4, 6]
  })
  const P = v => {
      const q = v.clone().project(k)
      return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H]
    },
    a = P(ekran.localToWorld(new THREE.Vector3(-EG / 2, EY / 2, 0))),
    b = P(ekran.localToWorld(new THREE.Vector3(EG / 2, -EY / 2, 0)))
  const o = { ekran: { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }, ufuk: P(new THREE.Vector3(0, 0, -65))[1] }
  o.laptop = yalniz(S, [L], () => cek(S, k, I, { n, poz: 1.05 }))
  o.golgeli = (() => {
    L.traverse(x => {
      if (x.isMesh)
        ((x.material = x.material.clone()), (x.material.colorWrite = false), (x.material.depthWrite = false))
    })
    return cek(S, k, I, { n, poz: 1.05 })
  })()
  L.visible = false
  o.bos = cek(S, k, I, { n, poz: 1.05 })
  return o
}
// --- 2. Telefonlar: krem mermer üstünde, tepeden. Kemerli pencerenin gölgesi masaya düşer ---
async function telefonSahne(n) {
  const S = new THREE.Scene(),
    olcek = 390 / 6.72,
    k = new THREE.OrthographicCamera(-W / 2 / olcek, W / 2 / olcek, H / 2 / olcek, -H / 2 / olcek, 1, 200)
  k.position.set(0, 100, 0)
  k.up.set(0, 0, -1)
  k.lookAt(0, 0, 0)
  k.updateProjectionMatrix()
  k.updateMatrixWorld()
  const mt = await doku('/photoshop/doku-mermer-krem.webp', 1),
    masa = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 60),
      mat('#fffaf0', { map: mt, roughness: 0.3, envMapIntensity: 0.22 })
    )
  mt.repeat.set(2.6, 1.95)
  masa.rotation.x = -Math.PI / 2
  masa.receiveShadow = true
  S.add(masa)
  const T = [-10.6, 0, 10.6].map((x, i) => {
    const t = telefon()
    t.rotation.x = -Math.PI / 2
    t.position.set(x, 0.02, i === 1 ? -0.75 : 0.75)
    S.add(t)
    return t
  })
  S.updateMatrixWorld(true)
  // Pencere: kemerli açıklıklar ve kayıtlar, yalnızca gölgesi görünür
  const duvar = new THREE.Shape()
  duvar.moveTo(-90, -70)
  duvar.lineTo(90, -70)
  duvar.lineTo(90, 70)
  duvar.lineTo(-90, 70)
  for (const x of [-27, 0, 27]) {
    const d = new THREE.Path()
    d.moveTo(x - 10.5, -26)
    d.lineTo(x + 10.5, -26)
    d.lineTo(x + 10.5, 12)
    d.absarc(x, 12, 10.5, 0, Math.PI)
    d.lineTo(x - 10.5, -26)
    duvar.holes.push(d)
  }
  const g = new THREE.Mesh(
    new THREE.ShapeGeometry(duvar, 40),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })
  )
  g.castShadow = true
  S.add(g)
  const kayit = new THREE.Group()
  for (const x of [-27, 0, 27]) {
    for (const [w, h, X, Y] of [
      [0.9, 52, x, -3],
      [21, 0.9, x, -8],
      [21, 0.9, x, 6]
    ]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), g.material)
      b.position.set(X, Y, 0)
      b.castShadow = true
      kayit.add(b)
    }
  }
  g.add(kayit)
  const az = -2.3,
    el = 0.72,
    y = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az))
  g.position.copy(y).multiplyScalar(62)
  g.position.x += 3
  g.lookAt(0, 0, 0)
  g.rotateZ(0.12)
  const I = isikYap(S, {
    yon: az,
    yukseklik: el,
    yay: 0.045,
    oran: 0.5,
    guc: 2.7,
    tavan: 1.55,
    alan: 30,
    hedef: [0, 0, 0],
    renk: '#ffe9c4'
  })
  const kur0 = I.kur
  I.kur = (a, b, c) => {
    kur0(a, b, c)
    g.visible = c < 0.5
  }
  const o = {
    ekran: T.map(t => {
      const q = t.localToWorld(new THREE.Vector3(-t.userData.G / 2, t.userData.Y / 2, 0)).project(k),
        w = t.userData.G * olcek,
        h = t.userData.Y * olcek
      return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, w, h, R: t.userData.R * olcek }
    })
  }
  o.telefon = yalniz(S, [...T, g], () => cek(S, k, I, { n, poz: 1.12 }))
  T.forEach(t =>
    t.traverse(x => {
      if (x.isMesh) {
        x.material = x.material.clone()
        x.material.colorWrite = false
        x.material.depthWrite = false
      }
    })
  )
  o.golgeli = cek(S, k, I, { n, poz: 1.12 })
  T.forEach(t => {
    t.visible = false
  })
  o.bos = cek(S, k, I, { n, poz: 1.12 })
  return o
}
window.maket = { laptop: laptopSahne, telefon: telefonSahne }
