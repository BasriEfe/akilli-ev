// Görüntü işleme: sahne önce HDR tampona çizilir. Temas gölgesi, ışık taşması, alan derinliği ve renk ayarı sonda eklenir
import { THREE, mobil, HAZIR } from './lib3.js'
const UST = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const ORTAK = /* glsl */ `varying vec2 v; uniform sampler2D tDerin; uniform mat4 uPi; uniform vec2 uPx;
vec3 konum(vec2 u){ float d=texture2D(tDerin,u).r; vec4 p=uPi*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`
// Derinlik önce yarım boyutta metreye çevrilir: örtme hesabı bu küçük dokudan hızlı okur
const METRE = /* glsl */ `varying vec2 v; uniform sampler2D tDerin; uniform vec2 uYU; void main(){ float d=texelFetch(tDerin,ivec2(gl_FragCoord.xy)*2,0).r; gl_FragColor=vec4(d>=.99999?1e5:uYU.x*uYU.y/(uYU.y-d*(uYU.y-uYU.x)),0.,0.,1.); }`
// Yarım çözünürlükte ortam örtmesi: derinlikten konum ve normal çıkarılır, çevredeki 9 noktaya bakılır
const ORTME = /* glsl */ `varying vec2 v; uniform sampler2D tZ; uniform vec2 uPx,uF,uTam; uniform float uR,uOlcek,uUzak;
vec3 yer(vec2 u){ ivec2 q=clamp(ivec2(floor(u/uPx)),ivec2(0),ivec2(1./uPx+.5)-1); float z=texelFetch(tZ,q,0).r; return vec3(((vec2(q)*2.+.5)*uTam*2.-1.)*uF*z,-z); }
void main(){ vec3 P=yer(v); if(-P.z>uUzak){ gl_FragColor=vec4(1.,-P.z,0.,1.); return; }
  vec3 a=yer(v+vec2(uPx.x,0.)),b=yer(v-vec2(uPx.x,0.)),c=yer(v+vec2(0.,uPx.y)),d=yer(v-vec2(0.,uPx.y));
  vec3 dx=abs(a.z-P.z)<abs(b.z-P.z)?a-P:P-b, dy=abs(c.z-P.z)<abs(d.z-P.z)?c-P:P-d; vec3 N=normalize(cross(dx,dy));
  vec2 g=mod(floor(gl_FragCoord.xy),4.); float n=(mod(g.x*5.+g.y*7.+floor(g.y*.5)*3.,16.)+.5)/16., t=n*6.2832, r=min(uOlcek*uR/-P.z,.14), o=0.;
  for(int i=0;i<9;i++){ float k=(float(i)+.5+n*.5)/9.5; float q=t+float(i)*2.39996; vec3 w=yer(v+vec2(cos(q)*uPx.x/uPx.y,sin(q))*r*k)-P; float m=length(w); o+=max(0.,dot(N,w)/(m+.0001)-.09)*(1.-smoothstep(uR*.45,uR*1.25,m)); }
  gl_FragColor=vec4(pow(clamp(1.-o/9.*2.7,0.,1.),1.25),-P.z,0.,1.); }`
// 4x4 bulanıklık gürültü desenini tam kapatır; derinliği farklı komşular karışmaz
const YUMUSAT = /* glsl */ `varying vec2 v; uniform sampler2D tA; uniform vec2 uPx;
void main(){ vec2 m=texture2D(tA,v).rg; float s=0.,k=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 q=texture2D(tA,v+vec2(x,y)*uPx).rg; float w=step(abs(q.g-m.g),.035*m.g+.02); s+=q.r*w; k+=w; } gl_FragColor=vec4(k>.01?s/k:m.r,m.g,0.,1.); }`
const PARLAK = /* glsl */ `varying vec2 v; uniform sampler2D tA; uniform vec2 uPx; uniform float uEsik; vec3 al(vec2 u){ vec4 c=texture2D(tA,u); return min(c.rgb,vec3(14.)); }
void main(){ vec3 c=vec3(0.); float t=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.); vec3 s=al(v+o*uPx); float w=1./(1.+max(s.r,max(s.g,s.b))); c+=s*w; t+=w; } c/=t; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*max(0.,l-uEsik)/max(l,.001),1.); }`
const KUCULT = /* glsl */ `varying vec2 v; uniform sampler2D tA; uniform vec2 uPx; void main(){ gl_FragColor=vec4((texture2D(tA,v+uPx*vec2(-1.,-1.)).rgb+texture2D(tA,v+uPx*vec2(1.,-1.)).rgb+texture2D(tA,v+uPx*vec2(-1.,1.)).rgb+texture2D(tA,v+uPx).rgb)*.25,1.); }`
const BUYUT = /* glsl */ `varying vec2 v; uniform sampler2D tA,tB; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=texture2D(tB,v).rgb*4.; s+=(texture2D(tB,v+vec2(uPx.x,0.)).rgb+texture2D(tB,v-vec2(uPx.x,0.)).rgb+texture2D(tB,v+vec2(0.,uPx.y)).rgb+texture2D(tB,v-vec2(0.,uPx.y)).rgb)*2.; s+=texture2D(tB,v+uPx).rgb+texture2D(tB,v-uPx).rgb+texture2D(tB,v+vec2(uPx.x,-uPx.y)).rgb+texture2D(tB,v+vec2(-uPx.x,uPx.y)).rgb; gl_FragColor=vec4(texture2D(tA,v).rgb+s/16.*uK,1.); }`
const SON =
  ORTAK +
  /* glsl */ `uniform sampler2D tS,tO,tP; uniform float uVar,uOrtme,uTasma,uPoz,uOdak,uBulan,uSicak,uDoy,uVin,uFlas; uniform vec2 uYari;
const mat3 IC=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
const mat3 DIS=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
const mat3 GENIS=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), DAR=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
vec3 film(vec3 c){ c=IC*(GENIS*(c*uPoz)); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 a=c*c,b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  // Görünüm: biraz daha tok gölge ve canlı renk
  c=pow(max(c,0.),vec3(1.32,1.30,1.28))*1.04; float l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*uDoy; c=DIS*c; return clamp(DAR*pow(max(c,0.),vec3(2.2)),0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){ vec4 s=texture2D(tS,v); float dz=texture2D(tDerin,v).r; float z=-konum(v).z;
  // Alan derinliği: odak dışındaki uzak yüzeyler yumuşar, yakındaki kenarlar temiz kalır
  if(uBulan>.01){ float co=clamp((z-uOdak)/z*2.4-.25,0.,1.)*uBulan; if(co>.02){ vec4 t=s; float k=1.; float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; for(int i=0;i<18;i++){ float q=n+float(i)*2.39996, r=sqrt((float(i)+.5)/18.)*co*uYari.y; vec2 u=v+vec2(cos(q)*uYari.x,sin(q))*r; float zz=-konum(u).z; float w=smoothstep(uOdak*1.08,uOdak*1.35,zz); t+=texture2D(tS,u)*w; k+=w; } s=t/k; } }
#ifdef SAYDAM
  // Cihaz ekranı: zemin saydam kalır. Alfa 1'i aşan pikseller hazır renkli ekran yüzeyidir
  float a=min(s.a,1.), hz=clamp(s.a-1.,0.,1.); vec3 c=s.rgb/max(a,.004), t=texture2D(tP,v).rgb*uTasma; if(uOrtme>.01&&uVar>.5) c*=mix(1.,texture2D(tO,v).r,uOrtme*(1.-hz));
  c=mix(film(c+t),c,hz); gl_FragColor=vec4(mix(srgb(film(t)),srgb(c),a),a); return;
#else
  float a=clamp(s.a,0.,1.); vec3 c=s.rgb;
  if(uOrtme>.01&&uVar>.5){ float o=texture2D(tO,v).r; float l=dot(c,vec3(.3,.6,.1)); o=mix(1.,o,uOrtme*a*(1.-smoothstep(.9,3.,l)*.7)); c*=mix(vec3(o),vec3(1.)-(1.-o)*vec3(.88,.95,1.),.6); }
  c+=texture2D(tP,v).rgb*uTasma;
  c=mix(c,film(c),a);
  float l=dot(c,vec3(.3,.6,.1)); c*=mix(vec3(1.),mix(vec3(.965,.99,1.05),vec3(1.03,1.,.955),smoothstep(.02,.55,l)),uSicak);
  vec2 q=v-.5; c*=1.-dot(q,q)*uVin; c+=uFlas;
  c=srgb(c); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  gl_FragColor=vec4(c,1.);
#endif
}`
export class Isleme {
  constructor(cizici, saydam) {
    this.r = cizici
    this.saydam = saydam
    this.duzey = mobil ? 1 : 2 // 2: hepsi, 1: örtme ve bulanıklık kapalı, 0: kenar yumuşatma da az
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.sah = new THREE.Scene()
    this.yuz = new THREE.Mesh(g)
    this.yuz.frustumCulled = false
    this.sah.add(this.yuz)
    const V2 = () => ({ value: new THREE.Vector2() }),
      T = () => ({ value: null }),
      m = (f, u) =>
        new THREE.ShaderMaterial({
          uniforms: u,
          vertexShader: UST,
          fragmentShader: f,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          blending: THREE.NoBlending
        })
    const pi = { value: new THREE.Matrix4() },
      der = T()
    this.der = der
    this.pi = pi
    this.mZ = m(METRE, { tDerin: der, uYU: V2() })
    this.mO = m(ORTME, {
      tZ: T(),
      uF: V2(),
      uTam: V2(),
      uPx: V2(),
      uR: { value: 0.55 },
      uOlcek: { value: 1 },
      uUzak: { value: 420 }
    })
    this.mY = m(YUMUSAT, { tA: T(), uPx: V2() })
    this.mP = m(PARLAK, { tA: T(), uPx: V2(), uEsik: { value: 1.15 } })
    this.mK = m(KUCULT, { tA: T(), uPx: V2() })
    this.mB = m(BUYUT, { tA: T(), tB: T(), uPx: V2(), uK: { value: 0.8 } })
    this.mKopya = m('varying vec2 v; uniform sampler2D tA; void main(){ gl_FragColor=texture2D(tA,v); }', { tA: T() })
    this.mS = m(SON, {
      tDerin: der,
      uPi: pi,
      uPx: V2(),
      tS: T(),
      tO: T(),
      tP: T(),
      uVar: { value: 0 },
      uOrtme: { value: 0 },
      uTasma: { value: 0.5 },
      uPoz: { value: 1 },
      uOdak: { value: 20 },
      uBulan: { value: 0 },
      uSicak: { value: 1 },
      uDoy: { value: 1.14 },
      uVin: { value: 0.32 },
      uFlas: { value: 0 },
      uYari: V2()
    })
    this.u = this.mS.uniforms
    if (saydam) this.mS.defines = { SAYDAM: '' }
  }
  boyut(w, h) {
    if (this.w === w && this.h === h) return
    this.w = w
    this.h = h
    this.sil()
    const F = THREE.HalfFloatType,
      L = THREE.LinearFilter,
      N = THREE.NearestFilter
    // Sahne yalnızca aynı türden bu üç hedefe çizilir; tür değişseydi kart bütün malzemeleri yeniden derlerdi
    const cizimHedefi = (w, h) => {
      const t = new THREE.WebGLRenderTarget(w, h, {
        type: F,
        samples: this.duzey ? 4 : 2,
        minFilter: L,
        magFilter: L,
        generateMipmaps: false
      })
      t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
      t.depthTexture.minFilter = t.depthTexture.magFilter = N
      return t
    }
    this.hedef = cizimHedefi(w, h)
    this.kucuk = cizimHedefi(4, 4) // malzemelerin ilk çizimi burada denenir, ekranda görünmez
    this.sonda = cizimHedefi(256, 256) // oda ışığı ölçülürken bakılan yön
    this.der.value = this.hedef.depthTexture
    const y = (k, f = L, o = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k)), {
        type: F,
        minFilter: f,
        magFilter: f,
        depthBuffer: false,
        generateMipmaps: false,
        ...o
      })
    this.der2 = this.duzey > 1 ? y(2, N, { type: THREE.FloatType, format: THREE.RedFormat }) : null
    this.ort = this.duzey > 1 ? [y(2, N, { format: THREE.RGFormat }), y(2, L, { format: THREE.RGFormat })] : null
    this.zin = [2, 4, 8, 16, 32].map(k => y(k))
    this.cik = [2, 4, 8, 16].map(k => y(k))
  }
  sil() {
    for (const t of [this.hedef, this.kucuk, this.sonda]) t?.depthTexture.dispose()
    ;[
      this.hedef,
      this.kucuk,
      this.sonda,
      this.der2,
      ...(this.ort || []),
      ...(this.zin || []),
      ...(this.cik || [])
    ].forEach(t => t?.dispose())
  }
  gec(m, t) {
    this.yuz.material = m
    this.r.setRenderTarget(t)
    this.r.render(this.sah, this.kam)
  }
  // Bir noktadan altı yöne bakıp görüntüleri küp dokuya yazar
  kupCek(sahne, kup) {
    kup.children.forEach((kam, yuz) => {
      this.r.setRenderTarget(this.sonda)
      this.r.render(sahne, kam)
      this.mKopya.uniforms.tA.value = this.sonda.texture
      this.yuz.material = this.mKopya
      this.r.setRenderTarget(kup.renderTarget, yuz)
      this.r.render(this.sah, this.kam)
    })
    this.r.setRenderTarget(null)
  }
  hazirla() {
    this.r.setRenderTarget(this.hedef)
  } // shader derlemesi de aynı hedefe göre yapılır
  // Görüntü işlemenin kendi programlarını derler
  derle() {
    for (const m of [this.mZ, this.mO, this.mY, this.mP, this.mK, this.mB, this.mKopya, this.mS]) {
      this.yuz.material = m
      this.r.setRenderTarget(m === this.mS ? null : this.hedef)
      this.r.compile(this.sah, this.kam)
    }
  }
  ciz(sahne, kam) {
    const r = this.r,
      u = this.u
    HAZIR.value = this.saydam ? 2 : 0
    r.setRenderTarget(this.hedef)
    r.render(sahne, kam)
    HAZIR.value = 1
    this.pi.value.copy(kam.projectionMatrixInverse)
    const kar = r.autoClear
    r.autoClear = false
    u.uVar.value = this.ort ? 1 : 0
    if (this.ort && u.uOrtme.value > 0.01) {
      const [a, b] = this.ort,
        o = this.mO.uniforms,
        P = kam.projectionMatrix.elements
      this.mZ.uniforms.uYU.value.set(kam.near, kam.far)
      this.gec(this.mZ, this.der2)
      o.tZ.value = this.der2.texture
      o.uF.value.set(1 / P[0], 1 / P[5])
      o.uTam.value.set(1 / this.w, 1 / this.h)
      o.uPx.value.set(1 / a.width, 1 / a.height)
      o.uOlcek.value = P[5] * 0.5
      this.gec(this.mO, a)
      this.mY.uniforms.tA.value = a.texture
      this.mY.uniforms.uPx.value.set(1 / a.width, 1 / a.height)
      this.gec(this.mY, b)
      u.tO.value = b.texture
    }
    const Z = this.zin,
      C = this.cik
    this.mP.uniforms.tA.value = this.hedef.texture
    this.mP.uniforms.uPx.value.set(0.5 / Z[0].width, 0.5 / Z[0].height)
    this.gec(this.mP, Z[0])
    for (let i = 1; i < Z.length; i++) {
      this.mK.uniforms.tA.value = Z[i - 1].texture
      this.mK.uniforms.uPx.value.set(0.5 / Z[i].width, 0.5 / Z[i].height)
      this.gec(this.mK, Z[i])
    }
    let on = Z.at(-1)
    for (let i = C.length - 1; i >= 0; i--) {
      const q = this.mB.uniforms
      q.tA.value = Z[i].texture
      q.tB.value = on.texture
      q.uPx.value.set(1 / on.width, 1 / on.height)
      this.gec(this.mB, C[i])
      on = C[i]
    }
    u.tP.value = on.texture
    u.tS.value = this.hedef.texture
    u.uYari.value.set(this.h / this.w, 0.0105)
    this.gec(this.mS, null)
    r.autoClear = kar
  }
}
