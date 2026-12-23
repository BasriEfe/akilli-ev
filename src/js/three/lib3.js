// Ortak 3D kütüphanesi: malzemeler, geometri yardımcıları, model yükleyici
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ODALAR } from '../core/devices.js'
export { THREE, mergeGeometries }
export const KOK = import.meta.env.BASE_URL
export const mobil = matchMedia('(pointer:coarse)').matches || innerWidth < 800

// --- Uzun işleri bölmek ---
// nefes: sırayı tarayıcıya bırakır, ekran çizilir ve dokunuşlar işlenir. araVer: bunu yalnızca 8 ms dolduysa yapar
const kanal = new MessageChannel(), bekleyen = []
let sonNefes = 0
kanal.port1.onmessage = () => { sonNefes = performance.now(); bekleyen.shift()() }
export const nefes = () => new Promise(devam => { bekleyen.push(devam); kanal.port2.postMessage(0) })
export const araVer = () => (performance.now() - sonNefes > 8 ? nefes() : undefined)

// --- Yükleme takibi (preloader gerçek yüzdeyi buradan okur) ---
export const yonetici = new THREE.LoadingManager()
const tl = new THREE.TextureLoader(yonetici)
const draco = new DRACOLoader(yonetici).setDecoderPath({ js: KOK + 'draco/draco_wasm_wrapper.js', wasm: KOK + 'draco/draco_decoder.wasm' })
const gltf = new GLTFLoader(yonetici).setDRACOLoader(draco)

// --- Oda ışıkları: her nokta ışık yalnızca kendi odasını aydınlatır, duvardan sızmaz ---
export const ISIKLAR = [...Object.keys(ODALAR), 'tv', 'somine', 'basucu', 'gecelamba', 'masalamba', 'makyaj', 'lobi']
const isikOda = { tv: 'salon', somine: 'salon', basucu: 'yatak', gecelamba: 'cocuk', masalamba: 'calisma', makyaj: 'yatak' }
const N = ISIKLAR.length, OD = Object.keys(ODALAR).length
const f = n => Number(n).toFixed(2)
const EK = { lobi: { kutu: [8, 12, -1.5, 8] } } // kat holü bir oda değil ama ışığı var
const kutular = ISIKLAR.map(i => { const k = (EK[i] || ODALAR[isikOda[i] || i]).kutu; return `vec4(${k.map(f).join(',')})` }).join(',')
const C = THREE.ShaderChunk
// Bütün gerçekçi malzemelerin paylaştığı değişkenler. Düz nesne oldukları için kopyalanmaz, tek yerden değişir
export const ORTAK = { uOdaA: { value: { x: 0, y: 0, z: 0, w: 0 } }, uOdaB: { value: { x: 1, y: 1, z: 1, w: 0 } }, uSecili: { value: { x: 0, y: 0, z: 0, w: 0 } }, uDurum: { value: { x: 0, y: 0, z: 0, w: 0 } }, uHava: { value: { x: .66, y: .76, z: .86, w: 0 } } }
for (const k of ['standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, ORTAK)
// Sayılar malzemeye kopyalanır ve sonradan değişmez; bu yüzden üçü tek bir nesnede tutulur
for (const [ad, k] of [['uKis', 'x'], ['uHavaT', 'y'], ['uGolgeB', 'z']]) ORTAK[ad] = { get value() { return ORTAK.uDurum.value[k] }, set value(v) { ORTAK.uDurum.value[k] = v } }
// Ekran gibi hazır renkli yüzeyler: 0 iken son geçişte film tonlamasına girmez
export const HAZIR = { value: 1 }
C.lights_pars_begin += `
#if NUM_POINT_LIGHTS == ${N}
const vec4 ODA_KUTU[${N}] = vec4[${N}](${kutular});
bool odada(vec3 p, int i){ vec4 k=ODA_KUTU[i]; return p.x>k.x && p.x<k.y && p.z>k.z && p.z<k.w && p.y>-.15 && p.y<3.3; }
#endif
uniform vec4 uSecili,uHava,uDurum;
#define uKis uDurum.x
#define uHavaT uDurum.y
#define uGolgeB uDurum.z
float bg(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`
C.lights_fragment_begin = `
vec3 evYer = transpose(mat3(viewMatrix)) * (-vViewPosition - viewMatrix[3].xyz);
float evAO = 1.;
` + C.lights_fragment_begin
  // Işık bu odada değilse ya da sönükse hesabı hiç yapılmaz: kuş bakışını hızlandıran asıl adım
  .replace(/(pointLight = pointLights\[ i \];)([\s\S]*?RE_Direct\([^;]*;)/, `$1
#if NUM_POINT_LIGHTS == ${N}
  if(pointLight.color.r + pointLight.color.g > .001 && odada(evYer, UNROLLED_LOOP_INDEX)) {
#else
  {
#endif
$2 }`)
  .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', `vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
#if NUM_POINT_LIGHTS == ${N}
  vec3 evN = inverseTransformDirection(geometryNormal, viewMatrix);
  for(int i=0;i<${OD};i++) if(odada(evYer,i)){
    vec4 k=ODA_KUTU[i];
    // Sekmiş ışık (ucuz GI) ve köşelerde yumuşak temas karartması
    irradiance += pointLights[i].color * .055 * (i==${Object.keys(ODALAR).indexOf('balkon')} ? .3 : 1.);
    if(i!=${Object.keys(ODALAR).indexOf('balkon')}){
      vec2 a=min(evYer.xz-k.xz, k.yw-evYer.xz)+abs(evN.xz)*9.;
      float y=min(evYer.y,3.-evYer.y)+abs(evN.y)*9.;
      float d0=min(min(evYer.x-k.x,k.y-evYer.x),min(evYer.z-k.z,k.w-evYer.z));
      irradiance += pointLights[i].color*.42*(step(2.9,evYer.y)*step(evN.y,-.5)*exp(-abs(d0-.28)*2.)+(1.-step(.5,abs(evN.y)))*exp(-(3.-evYer.y)*2.8)*.42);
      evAO = mix(.5,1.,smoothstep(0.,.7,min(a.x,a.y)))*mix(.62,1.,smoothstep(0.,.5,y))*.72;
    }
    break;
  }
#endif`)
// Yansımalar odanın kutusuna göre düzeltilir: zemin ve cam gerçekten o odayı gösterir
C.envmap_physical_pars_fragment = C.envmap_physical_pars_fragment.replace('vec3 getIBLRadiance(', `uniform vec4 uOdaA,uOdaB;
  vec3 kutuYansi(vec3 r){ if(uOdaA.w<.5) return r; vec3 p=transpose(mat3(viewMatrix))*(-vViewPosition-viewMatrix[3].xyz); if(p.x<uOdaA.x-.2||p.x>uOdaB.x+.2||p.z<uOdaA.z-.2||p.z>uOdaB.z+.2||p.y<-.2||p.y>3.2) return r;
    vec3 a=(uOdaB.xyz-p)/r, b=(uOdaA.xyz-p)/r, m=max(a,b); float t=max(.0,min(min(m.x,m.y),m.z)); return p+r*t-vec3((uOdaA.x+uOdaB.x)*.5,1.5,(uOdaA.z+uOdaB.z)*.5); }
  vec3 getIBLRadiance(`).replace(/(reflectVec = transformDirectionByInverseViewMatrix\( reflectVec, viewMatrix \);)/, '$1\n reflectVec = kutuYansi( reflectVec );')
C.aomap_fragment += `
#if defined( RE_IndirectDiffuse ) && NUM_POINT_LIGHTS == ${N}
  reflectedLight.indirectDiffuse *= evAO; reflectedLight.indirectSpecular *= mix(.35,1.,evAO);
#endif`
// Bulut gölgeleri, uzaklaştıkça havaya karışma ve kuş bakışında seçilmeyen odaların kısılması
C.opaque_fragment = `
#if defined( STANDARD ) && defined( RE_IndirectDiffuse ) && !defined( HAVASIZ )
  if(evYer.y<-12.){ float mes=length(vViewPosition); outgoingLight*=1.-uGolgeB*smoothstep(.46,.74,bg(evYer.xz*.0052+uHavaT*.012)*.7+bg(evYer.xz*.017+uHavaT*.02)*.3); float hv=1.-exp(-pow(mes*uHava.w,1.35)); outgoingLight=mix(outgoingLight,uHava.xyz,clamp(hv,0.,.9))*mix(1.,.5,uKis); }
  else if(uKis>.004){ vec2 sq=max(uSecili.xz-evYer.xz,evYer.xz-uSecili.yw); float ic=1.-smoothstep(-.02,.10,max(sq.x,sq.y)); outgoingLight*=mix(1.,mix(.26,1.16,ic),uKis); }
#endif
` + C.opaque_fragment

// --- Dokular ---
// Aynı dosyayı kullanan malzemeler tek dokuyu paylaşır: ekran kartına bir kez gider
const dokular = {}
const doku = (yol, srgb, ayna) => (dokular[yol + !!srgb + !!ayna] ??= dokuYukle(yol, srgb, ayna))
const dokuYukle = (yol, srgb, ayna) => {
  const t = tl.load(KOK + yol); t.wrapS = t.wrapT = ayna ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const ph = (ad, o = {}, ts = 2) => { const m = new THREE.MeshStandardMaterial({ map: doku(`textures/${ad}_diff.webp`, 1), normalMap: doku(`textures/${ad}_nor.webp`), roughnessMap: doku(`textures/${ad}_rough.webp`), ...o }); m.userData.ts = ts; return m }
// Kumaşlar: yalnızca dokunun kabartması kullanılır, rengi biz veririz
const kms = (ad, renk, ts, { tuy, ...o } = {}) => { const m = new (tuy && !mobil ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ ...(tuy && !mobil ? { sheen: 1, sheenRoughness: .45, sheenColor: tuy } : {}), color: renk, roughness: .92, normalMap: doku(`textures/${ad}_nor.webp`), ...o }); m.userData.ts = ts; return m }
const ps = (ad, o = {}, ts = 3) => { const m = new THREE.MeshStandardMaterial({ map: doku(`photoshop/doku-${ad}.webp`, 1, 1), ...o }); m.userData.ts = ts; return m }
const duz = (color, roughness = .5, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o })
// Cam: karşıdan bakınca berrak, yandan bakınca yansıtır (Fresnel)
const camsi = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=mix(gl_FragColor.a,.62,pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),4.));') }; return m }
// Tembel malzeme kütüphanesi: yalnızca kullanılan doku indirilir
const tarif = {
  mermer: () => ps('mermer-krem', { roughness: .16, envMapIntensity: 1.1 }, 3.2), mermerMat: () => ps('mermer-krem', { roughness: .5 }, 2),
  lacivertMermer: () => ps('mermer-lacivert', { roughness: .14 }, 2), traverten: () => ps('traverten', { roughness: .68 }, 2.4),
  siva: () => ps('duvar-siva', { roughness: .88 }, 3), sivaKoyu: () => ps('duvar-siva', { roughness: .9, color: '#51617a' }, 3), sivaKahve: () => ps('duvar-siva', { roughness: .9, color: '#a98a6c' }, 3), sivaAcik: () => ps('duvar-siva', { roughness: .9, color: '#dfe6ea' }, 3),
  ceviz: () => ph('black_walnut_veneer_02', { roughness: .5, color: '#a3a39c' }, 1.4), parke: () => ph('herringbone_parquet', { color: '#a59d92' }, 2.2),
  keten: () => kms('rough_linen', '#e6dac6', .6), kadife: () => kms('velour_velvet', '#24406b', .7, { roughness: .8, tuy: '#5f86c4' }), bukle: () => kms('terry_cloth', '#e6dbc9', .35, { tuy: '#a89880' }), deri: () => ph('brown_leather', {}, 1), havlu: () => kms('terry_cloth', '#f2ece0', .4), hali: () => kms('terry_cloth', '#cdb999', .7), haliLacivert: () => kms('terry_cloth', '#2c466f', .7),
  pirinc: () => duz('#c2965a', .28, 1), pirincKoyu: () => duz('#7b5a33', .4, 1), krom: () => duz('#e2dfda', .16, 1, { envMapIntensity: .8 }), celik: () => duz('#b9b4ac', .38, .85, { envMapIntensity: .7 }), siyah: () => duz('#111419', .35, .3), mat: () => duz('#1b1f26', .8), beyaz: () => duz('#f3f0ea', .35), beyazMat: () => duz('#ece7dd', .8), lacivert: () => duz('#1a2c47', .45), karamel: () => duz('#a9713d', .55), gri: () => duz('#73777c', .6), seramik: () => duz('#fbf9f4', .08),
  cam: () => camsi(duz('#4d6570', .02, 0, { transparent: true, opacity: .07, depthWrite: false })), camKoyu: () => duz('#0a0f18', .05, .4, { envMapIntensity: 1.3 }), buzlu: () => duz('#e8f1f4', .6, 0, { transparent: true, opacity: .45, depthWrite: false }),
  su: () => duz('#7fc1d4', .04, 0, { transparent: true, opacity: .55, depthWrite: false }), yaprak: () => duz('#4c6b3c', .7, 0, { side: 2 }), toprak: () => duz('#3b2a1e', 1), kan: () => duz('#b5472f', .5),
  battaniye: () => kms('terry_cloth', '#93603c', .5, { side: 2 }), yaprakCift: () => duz('#4c7a3a', .55, 0, { side: 2 }), kagit: () => duz('#ddd2bc', .9, 0, { side: 2 }), bayrak1: () => duz('#b5472f', .9, 0, { side: 2 }), bayrak2: () => duz('#e6d6b6', .9, 0, { side: 2 }), bayrak3: () => duz('#2a466f', .9, 0, { side: 2 }), bayrak4: () => duz('#c1914f', .9, 0, { side: 2 })
}
const bellek = {}
export const M = new Proxy({}, { get: (_, k) => (bellek[k] ??= Object.assign(tarif[k](), { name: k })) })
export const isikli = (renk = '#ffe2b8', g = 1) => new THREE.MeshStandardMaterial({ color: '#191512', emissive: renk, emissiveIntensity: g, roughness: .4 })
export const ozel = duz

// --- Geometri yardımcıları ---
// Doku ölçeğini metreye bağlar: yüzey yönüne göre kutu izdüşümü
function metreUV(g, ts, o) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z, a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i))
    const [u, v] = b >= a && b >= c ? [x, z] : a >= c ? [z, y] : [x, y]
    uv[i * 2] = u / ts; uv[i * 2 + 1] = v / ts
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g
}
export function mk(ust, geo, mat, yer = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...yer); if (o.don) m.rotation.set(...o.don)
  if (mat.userData.ts && !o.uv) metreUV(geo, mat.userData.ts, m.position)
  m.castShadow = o.golge ?? !mat.transparent; m.receiveShadow = true
  if (o.dyn) m.userData.dyn = true; if (o.ad) m.name = o.ad
  ust.add(m); return m
}
export const B = (u, w, h, d, mat, yer, o = {}) => mk(u, o.r ? new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), mat, yer, o)
export const S = (u, r1, r2, h, mat, yer, o = {}) => mk(u, new THREE.CylinderGeometry(r1, r2, h, o.seg || 28, 1, !!o.acik), mat, yer, o)
export const K = (u, r, mat, yer, o = {}) => mk(u, new THREE.SphereGeometry(r, o.seg || 20, o.seg2 || 14, 0, Math.PI * 2, 0, o.yari ? Math.PI / 2 : Math.PI), mat, yer, o)
export const H = (u, r, t, mat, yer, o = {}) => mk(u, new THREE.TorusGeometry(r, t, o.s2 || 10, o.seg || 40, o.yay || Math.PI * 2), mat, yer, o)
export const L = (u, nok, mat, yer, o = {}) => mk(u, new THREE.LatheGeometry(nok.map(p => new THREE.Vector2(...p)), o.seg || 32), mat, yer, o)
export const X = (u, sekil, kal, mat, yer, o = {}) => mk(u, new THREE.ExtrudeGeometry(sekil, { depth: kal, bevelEnabled: !!o.pah, bevelSize: o.pah || 0, bevelThickness: o.pah || 0, bevelSegments: 2, curveSegments: o.cs || 16 }), mat, yer, o)
export const D2 = (u, w, h, mat, yer, o = {}) => mk(u, new THREE.PlaneGeometry(w, h, o.sx || 1, o.sy || 1), mat, yer, { golge: false, ...o })
export const Boru = (u, nok, r, mat, o = {}) => mk(u, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nok.map(p => new THREE.Vector3(...p)), o.kapali), o.seg || 24, r, o.s2 || 8, o.kapali), mat, [0, 0, 0], o)
export const G = (ust, yer, don) => { const g = new THREE.Group(); if (yer) g.position.set(...yer); if (don) g.rotation.y = don; ust?.add(g); return g }
// Hareketli parça grubu: birleştirmeye girmez
export const DG = (ust, yer, don) => { const g = G(ust, yer, don); g.userData.dyn = true; return g }
export function kemerSekli(w, h, kalin = 0) { // Alttan açık kemer yolu
  const r = w / 2, s = new THREE.Path(); s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0); return s
}
// Aynı malzemeli sabit parçaları tek çizime indirir
export function birlestir(kok) {
  kok.updateMatrixWorld(true)
  const ters = kok.matrixWorld.clone().invert(), gr = new Map(), sil = []
  const gez = n => { if (n !== kok && n.userData.dyn) { birlestir(n); return }
    if (n.isMesh && !n.isInstancedMesh && !n.isSkinnedMesh && !Array.isArray(n.material) && n !== kok) { const k = n.material.uuid + n.castShadow; (gr.get(k) || gr.set(k, []).get(k)).push(n) }
    ;[...n.children].forEach(gez) }
  gez(kok)
  for (const l of gr.values()) {
    if (l.length < 2) continue
    const gs = l.map(m => { let g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(ters, m.matrixWorld))
      for (const a in g.attributes) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a)
      if (g.attributes.position.isInterleavedBufferAttribute || g.attributes.position.normalized || !(g.attributes.position.array instanceof Float32Array)) for (const a in g.attributes) { const s = g.attributes[a], y = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let c = 0; c < s.itemSize; c++) y[i * s.itemSize + c] = s.getComponent(i, c); g.setAttribute(a, new THREE.BufferAttribute(y, s.itemSize)) }
      for (const a of ['normal', 'uv']) for (const s = g.attributes[a]; s && (s.normalized || !(s.array instanceof Float32Array));) { const y = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let c = 0; c < s.itemSize; c++) y[i * s.itemSize + c] = s.getComponent(i, c); g.setAttribute(a, new THREE.BufferAttribute(y, s.itemSize)); break }
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.morphAttributes = {}; return g })
    const tek = mergeGeometries(gs); if (!tek) continue
    const m = new THREE.Mesh(tek, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; kok.add(m); l.forEach(x => sil.push(x))
  }
  sil.forEach(m => { if (m.children.length) { const b = new THREE.Group(); b.copy(m, false); m.parent.add(b); b.add(...m.children) } m.removeFromParent() })
  return kok
}
// --- CC0 modeller ---
const modeller = {}
export const modelYukle = ad => (modeller[ad] ??= gltf.loadAsync(`${KOK}models/${ad}.glb`).then(g => { g.scene.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; n.material.envMapIntensity = 1 } }); return g.scene }))
export async function model(ust, ad, yer = [0, 0, 0], don = 0, olcek = 1, sec) {
  const s = await modelYukle(ad); let k = s.clone()
  if (sec) { const ic = []; k.traverse(n => n.isMesh && ic.push(n)); ic.forEach((n, i) => { if (!sec(n, i)) n.removeFromParent() }) }
  const g = G(ust, yer, don); g.scale.setScalar(olcek); g.add(k); return g
}
// Küçük tuval dokusu (ekranlar, etiketler)
export function tuval(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ciz(x, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.ciz = fn => { fn(x, w, h); t.needsUpdate = true }; return t
}
const hazirAlfa = m => { m.onBeforeCompile = s => { s.uniforms.uHazir = HAZIR; s.fragmentShader = 'uniform float uHazir;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a*=uHazir;') }; return m }
export const ekranMat = t => hazirAlfa(new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
export const yaklas = (a, b, dt, h = 4) => a + (b - a) * (1 - Math.exp(-h * dt))
export const rasgele = t => { let s = t; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
