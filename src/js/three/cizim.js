// Açılış: sahne önce bembeyaz ekrana karakalemle çizilir, sonra üstüne dökülen boya gerçeğe dönüşür
import { THREE } from './lib3.js'
import gsap from 'gsap'
const SH = /* glsl */ `
uniform sampler2D uSahne,uKalem; uniform float uCiz,uBoya,uT; uniform vec2 uPx; uniform float uEn; varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
float lum(vec2 u){return dot(texture2D(uSahne,u).rgb,vec3(.3,.6,.1));}
// Boya lekesi: tohumlar sırayla patlar, aşağı doğru akar
float leke(vec2 s){ float d=9.; vec2 q=vec2(s.x*uEn,s.y); float o=uBoya*1.5;
  for(int i=0;i<9;i++){ float f=float(i); vec2 c=vec2(fract(f*.618+.12)*uEn,.97-fract(f*.381+.05)*.95); float t=max(0.,o-f*.052-.02); float r=t*t*.35+t*.62; vec2 e=q-c; float ak=smoothstep(.0,-.5,e.y)*n(vec2(q.x*26.,f))*.30*min(1.,t*3.); d=min(d,length(e*vec2(1.,e.y<0.?.78:1.))-r*(1.+ak)); }
  d+=(fb(q*3.1)-.5)*.20+(fb(q*11.+3.)-.5)*.055; return d; }
void main(){
  // Bütün ekran bembeyaz kâğıttır; kenar, masa ve gölge yok
  vec2 s=v; vec2 k=vec2(s.x*uEn,s.y); vec3 kag=vec3(1.);
  vec2 px=uPx*1.35; vec2 tit=(vec2(n(k*60.+floor(uT*5.)),n(k*60.+40.+floor(uT*5.)))-.5)*uPx*2.2; vec2 u=s+tit;
  float a=lum(u+px*vec2(-1,-1)),b=lum(u+px*vec2(0,-1)),c=lum(u+px*vec2(1,-1)),d=lum(u+px*vec2(-1,0)),e=lum(u+px*vec2(1,0)),f=lum(u+px*vec2(-1,1)),j=lum(u+px*vec2(0,1)),l=lum(u+px*vec2(1,1));
  float ken=length(vec2(c+2.*e+l-a-2.*d-f,f+2.*j+l-a-2.*b-c)); float isik=lum(s);
  float ac=smoothstep(0.,.22,uCiz*1.35-s.x*.55-(1.-s.y)*.35-n(k*5.)*.22); float gr=.55+.45*n(k*420.);
  float ink=smoothstep(.16,.62,ken)*.62*ac*gr;
  // Tarama: koyu bölgelerde çapraz çizgiler
  float t1=smoothstep(.35,.0,abs(fract((k.x+k.y)*92.+n(k*9.)*.9)-.5))*smoothstep(.52,.2,isik), t2=smoothstep(.35,.0,abs(fract((k.x-k.y)*92.+n(k*9.+4.)*.9)-.5))*smoothstep(.30,.06,isik); float ac2=smoothstep(.0,.3,uCiz*1.6-.55-s.x*.4-n(k*4.)*.2); ink+=(t1*.30+t2*.26)*gr*ac2;
  vec4 kl=texture2D(uKalem,s); ink=max(ink,kl.a*(.62+.38*gr)); vec3 cizim=mix(kag,vec3(.17,.18,.22),clamp(ink,0.,.92));
  float D=uBoya<=0.?1.:uBoya>=1.?-1.:leke(s); float ms=smoothstep(.006,-.006,D); vec3 ren=texture2D(uSahne,s).rgb;
  // Islak kenar: pigment birikir, içeride sulu boya kuruyup sahneye döner
  float kenar=smoothstep(-.055,0.,D)*ms, yas=smoothstep(-.42,-.02,D)*ms; float gri=dot(ren,vec3(.33)); vec3 sulu=mix(vec3(gri),ren,1.35)*(.86+.28*fb(k*7.))*mix(vec3(1.),kag,.55)+ (1.-ink)*.05; vec3 boya=mix(ren,sulu,yas); boya*=1.-kenar*.42; boya+=smoothstep(.012,.0,abs(D+.03))*.10*ms;
  boya=mix(boya,boya*(1.-ink*.5),yas);
  gl_FragColor=vec4(mix(cizim*mix(1.,.93,smoothstep(.05,0.,D)*(1.-ms)),boya,ms),1.);
}`
export class Cizim {
  constructor(ev) {
    this.ev = ev
    this.tv = document.createElement('canvas')
    this.x = this.tv.getContext('2d')
    this.kalem = new THREE.CanvasTexture(this.tv)
    this.kalem.colorSpace = THREE.NoColorSpace
    this.kalem.generateMipmaps = false
    this.kalem.minFilter = THREE.LinearFilter
    this.u = {
      uSahne: { value: null },
      uKalem: { value: this.kalem },
      uCiz: { value: 0 },
      uBoya: { value: 0 },
      uT: { value: 0 },
      uPx: { value: new THREE.Vector2() },
      uEn: { value: 1 }
    }
    this.sah = new THREE.Scene()
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.sah.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          uniforms: this.u,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: SH
        })
      )
    )
    this.boyut()
  }
  boyut() {
    const e = this.ev,
      r = e.cizici.getDrawingBufferSize(new THREE.Vector2())
    if (this.bw === r.x && this.bh === r.y) return
    const ilk = !this.bw
    this.bw = r.x
    this.bh = r.y
    this.u.uSahne.value?.dispose()
    const t = (this.u.uSahne.value = new THREE.FramebufferTexture(r.x, r.y))
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.colorSpace = THREE.NoColorSpace
    this.u.uPx.value.set(1 / r.x, 1 / r.y)
    this.u.uEn.value = e.en
    if (ilk) {
      const s = Math.min(1, 1800 / Math.max(e.w, e.h))
      this.tv.width = e.w * Math.min(2, 1.5) * s
      this.tv.height = e.h * 1.5 * s
    }
  }
  // Gerçek 3D köşelerden kalem çizgileri üretir
  cizgiler() {
    const V = (...a) => new THREE.Vector3(...a),
      L = [],
      W = this.tv.width,
      H = this.tv.height,
      pr = p => {
        const q = p.project(this.ev.kam)
        return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H]
      },
      ek = (n, g = 1, a = 0.7) => L.push({ n: n.map(p => pr(V(...p))), g, a })
    // Önce kulenin ana hatları kalın çizilir: ilk saniyede ne çizildiği anlaşılır
    const kose = (a, b, r) => {
      const n = [[-a, 0, b - r * 0.4]]
      for (let i = 0; i <= 5; i++) {
        const q = Math.PI - ((i / 5) * Math.PI) / 2
        n.push([-a + r + Math.cos(q) * r, 0, b - r + Math.sin(q) * r])
      }
      for (let i = 0; i <= 5; i++) {
        const q = Math.PI / 2 - ((i / 5) * Math.PI) / 2
        n.push([a - r + Math.cos(q) * r, 0, b - r + Math.sin(q) * r])
      }
      n.push([a, 0, -b + r])
      return n
    }
    for (const [x, z] of [
      [-11.55, 7.55],
      [11.55, 7.55],
      [11.55, -7.55]
    ])
      for (const d of [0, 0.16])
        ek(
          [
            [x + d, -89, z],
            [x + d, -20, z],
            [x, 47.6, z]
          ],
          1.9,
          0.9
        )
    for (const [a, b, y] of [
      [12, 8, 55],
      [12, 8, 55.4],
      [9, 5.7, 58.6],
      [9, 5.7, 59],
      [15, 11, -89]
    ])
      ek(
        kose(a, b, 2).map(q => [q[0], y, q[2]]),
        1.4,
        0.9
      )
    for (const x of [-7.5, 7.5])
      ek(
        [
          [x, 55.4, 4.2],
          [x, 58.6, 4.2]
        ],
        1.1,
        0.8
      )
    // Mimarın silik kılavuz çizgileri ana hatlarla aynı anda uzar
    const ilk = L.length
    const uzat = (a, b, k) => {
      const v = b.map((q, i) => (q - a[i]) * k)
      return [a.map((q, i) => q - v[i]), b.map((q, i) => q + v[i])]
    }
    for (const [x, z] of [
      [-12, 8],
      [12, 8],
      [12, -8],
      [-12, -8]
    ])
      ek(uzat([x, -100, z], [x, 48, z], 0.09), 0.7, 0.35)
    ek(uzat([-600, -101, -900], [600, -101, -900], 0.4), 0.8, 0.45)
    ek(uzat([-12, -100, 8], [-12, -100, -8], 5), 0.6, 0.25)
    ek(uzat([-12, -100, 8], [12, -100, 8], 2.5), 0.6, 0.25)
    const son = L.length
    // Dalgalanan balkonlar, aralarındaki kanatlar, giriş ve taçtaki kemerler
    for (let k = -26; k <= 14; k++) {
      const s = Math.min(1, Math.abs(k - 0.5) / 5),
        a = 13.35 * (1 + 0.052 * Math.sin(k * 0.36) * s),
        b = 9.35 * (1 + 0.075 * Math.sin(k * 0.36 + 1.9) * s),
        n = kose(a, b, 2.1)
      ek(
        n.map(q => [q[0], k * 3.4, q[2]]),
        1.25,
        0.85
      )
      if (k && k < 14)
        ek(
          n.map(q => [q[0], k * 3.4 + 1.04, q[2]]),
          0.55,
          0.45
        )
    }
    for (let i = 1; i < 6; i++)
      ek(
        [
          [-12 + i * 4, -88.4, 8.1],
          [-12 + i * 4, 47.6, 8.1]
        ],
        0.9,
        0.6
      )
    for (let i = 1; i < 4; i++)
      ek(
        [
          [12.1, -88.4, -8 + i * 4],
          [12.1, 47.6, -8 + i * 4]
        ],
        0.8,
        0.5
      )
    const kemer = (x, z, w, y, h) => {
      const r = w / 2,
        n = [[x - r, y, z]]
      for (let j = 0; j <= 8; j++) {
        const a = Math.PI * (1 - j / 8)
        n.push([x + Math.cos(a) * r, y + h - r + Math.sin(a) * r, z])
      }
      n.push([x + r, y, z])
      ek(n, 1, 0.8)
    }
    for (let i = 0; i < 6; i++) kemer(-10 + i * 4, 8.2, 3.1, 0, 2.75)
    for (let i = 0; i < 8; i++) {
      kemer(-11.8 + i * 3.375, 9.8, 2.5, -99.1, 9.6)
      kemer(-9.45 + i * 2.7, 7, 2, 47.6, 6.9)
    }
    for (const s of [-33, 33])
      for (const y of [-95.1, -94.65])
        ek(
          kose(15, 10.5, 4).map(q => [q[0] + s, y, q[2] - 4]),
          1,
          0.7
        )
    for (const R of [31, 40, 50, 60]) {
      const n = []
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * 6.35 + 0.4
        n.push([Math.cos(a) * R, -99.8, 6 + Math.sin(a) * R * 0.84])
      }
      ek(n, 0.9, 0.6)
    }
    const t = this.ev.dunya.tekne
    for (const g of t) {
      const { x, y, z } = g.position,
        b = g.scale.y,
        s = Math.sign(g.scale.x)
      ek(
        [
          [x + 0.06 * b * s, y, z],
          [x + 0.06 * b * s, y + 1.3 * b, z],
          [x + 0.56 * b * s, y, z],
          [x - 0.44 * b * s, y, z],
          [x, y + 1.4 * b, z]
        ],
        1,
        0.8
      )
    }
    const r = (() => {
      let s = 9
      return () => (s = (s * 16807) % 2147483647) / 2147483647
    })()
    let top = 0
    for (const [q, c] of L.entries()) {
      const n = []
      let u = 0
      for (let i = 1; i < c.n.length; i++) {
        const [a, b] = [c.n[i - 1], c.n[i]],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]),
          k = Math.max(1, Math.min(60, Math.ceil(d / 14)))
        if (!isFinite(d)) continue
        for (let j = i > 1 ? 1 : 0; j <= k; j++)
          n.push([
            a[0] + ((b[0] - a[0]) * j) / k + (r() - 0.5) * 1.1,
            a[1] + ((b[1] - a[1]) * j) / k + (r() - 0.5) * 1.1
          ])
        u += d
      }
      c.n = n
      const es = q >= ilk && q < son
      c.bas = es ? 0 : top
      c.u = Math.max(10, u) ** 0.72
      if (!es) top += c.u
    }
    L.forEach(c => {
      c.bas /= top
      c.u /= top
    })
    return L
  }
  kalemCiz(k) {
    // yalnızca yeni kısım çizilir
    const x = this.x
    x.lineCap = x.lineJoin = 'round'
    for (const c of this.L) {
      const a = (k - c.bas) / Math.max(c.u, 0.012)
      if (a <= 0 || c.b) continue
      const son = Math.min(c.n.length - 1, Math.floor(a * c.n.length)),
        bas = c.i || 0
      if (son <= bas) {
        if (a >= 1) c.b = 1
        continue
      }
      x.strokeStyle = `rgba(30,32,40,${c.a})`
      x.lineWidth = ((c.g * this.tv.width) / 1500) * 1.25
      x.beginPath()
      x.moveTo(...c.n[bas])
      for (let i = bas + 1; i <= son; i++) x.lineTo(...c.n[i])
      x.stroke()
      c.i = son
      if (a >= 1) c.b = 1
    }
    this.kalem.needsUpdate = true
  }
  async oyna(asama) {
    const e = this.ev
    e.donuk = true
    e.poz(0)
    this.L = this.cizgiler()
    const u = this.u
    const f = dt => {
      this.boyut()
      u.uT.value += dt
      const r = e.cizici
      r.copyFramebufferToTexture(u.uSahne.value)
      const a = r.autoClear
      r.autoClear = false
      r.render(this.sah, this.kam)
      r.autoClear = a
    }
    const c = { k: 0 }
    e.sonraki.push(f)
    f(0)
    asama?.('basla')
    await new Promise(ok => {
      this.zaman = gsap
        .timeline({ onComplete: ok })
        .to(c, { k: 1.02, duration: 2.9, ease: 'sine.out', onUpdate: () => this.kalemCiz(c.k) }, 0.05)
        .to(u.uCiz, { value: 1, duration: 1.8, ease: 'none' }, 1)
        .call(() => asama?.('boya'), null, 2.55)
        .to(u.uBoya, { value: 1, duration: 2.5, ease: 'power1.in' }, 2.6)
        .call(() => asama?.('bitti'), null, 4.25)
    })
    e.sonraki.splice(e.sonraki.indexOf(f), 1)
    e.donuk = false
    u.uSahne.value.dispose()
    this.kalem.dispose()
  }
  atla() {
    this.zaman?.timeScale(6)
  }
}
