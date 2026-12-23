// Dış dünya: gökyüzü, deniz, dağlar, şehir, gökdelen, kuşlar ve gece/gündüz döngüsü
import {
  THREE,
  ORTAK,
  MALZEME,
  KOK,
  yonetici,
  mobil,
  mergeGeometries,
  grupKoy,
  kutuKoy,
  silindirKoy,
  parcaKoy,
  rasgele,
  kemerSekli,
  tuval,
  isikliMalzeme,
  nefes,
  araVer,
  derleyipYap
} from './lib3.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
const ZEMIN = -100,
  DENIZ = -103,
  KAT = 3.4
// Tüm dünya shader'larının paylaştığı değişkenler
export const U = {
  uT: { value: 0 },
  uGece: { value: 0 },
  uAksam: { value: 0 },
  uBulut: { value: 0 },
  uGunes: { value: new THREE.Vector3(0, 1, 0) },
  uGun: { value: null },
  uBatim: { value: null },
  uSil: { value: 0 },
  uDalga: { value: null },
  uGokK: { value: 1 },
  uDag: { value: null }
}
const GOK = /* glsl */ `
uniform float uGokK; vec4 cik(vec3 c){ return vec4(pow(max(c,0.),vec3(2.2))*uGokK,0.); }
uniform sampler2D uGun,uBatim; uniform float uGece,uAksam,uBulut,uT; uniform vec3 uGunes;
float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(vec3(i,1.)),hs(vec3(i+vec2(1,0),1.)),f.x),mix(hs(vec3(i+vec2(0,1),1.)),hs(vec3(i+1.,1.)),f.x),f.y);}
vec2 gokUV(vec3 d,float r){ float u=atan(d.z,d.x)/6.28318+.5+r; float v=(.5-asin(clamp(d.y,-1.,1.))/3.14159)/.537; return vec2(fract(u),1.-clamp(v,0.,.925)); }
vec3 gok(vec3 d){
  d=normalize(vec3(d.x,max(d.y,.004),d.z));
  vec3 g=textureLod(uGun,gokUV(d,-.261+uT*.00003),0.).rgb;
  vec3 a=textureLod(uBatim,gokUV(d,.865),0.).rgb;
  float gri=dot(g,vec3(.33)); vec3 kapali=mix(vec3(.50,.55,.61),vec3(.76,.79,.82),smoothstep(.15,.75,gri))*mix(1.,.82,d.y);
  { float mv=smoothstep(.02,.30,g.b-g.r); g=mix(g,g*vec3(.80,1.10,1.12)+vec3(.015,.035,.05),mv); g*=1.06; }
  g=mix(g,kapali,uBulut);
  a=pow(a,vec3(1.1))*vec3(1.1,.95,.88);
  vec3 n=mix(vec3(.075,.115,.205),vec3(.014,.026,.066),smoothstep(0.,.6,d.y));
  n+=g*vec3(.028,.036,.06)*(1.+uBulut);
  n+=vec3(.16,.09,.04)*exp(-d.y*9.)*.35;
  vec3 sp=d*150., c=floor(sp); float y=step(.972,hs(c))*smoothstep(.17,.0,length(fract(sp)-.5-(vec3(hs(c+1.),hs(c+2.),hs(c+4.))-.5)*.5))*smoothstep(.02,.3,d.y)*(1.-uBulut);
  n+=y*vec3(.9,.95,1.)*(.35+.65*hs(c+3.))*(.7+.3*sin(uT*2.+hs(c)*40.));
  vec3 ay=normalize(vec3(.34,.34,-.88)); float m=dot(d,ay);
  float disk=0.; if(m>.9996){ vec3 ax=normalize(cross(ay,vec3(0.,1.,0.))), ab=cross(ax,ay); vec2 mq=vec2(dot(d,ax),dot(d,ab))/.0158; float md=length(mq), ma=vn(mq*1.5+4.2)*.6+vn(mq*3.6+9.)*.28+vn(mq*9.)*.12; disk=smoothstep(1.,.93,md)*(1.-.42*smoothstep(.40,.66,ma))*(.80+.20*sqrt(max(0.,1.-md*md))); }
  n+=(disk*vec3(.99,.96,.88)+pow(max(m,0.),1800.)*.18+pow(max(m,0.),36.)*.10*vec3(.6,.72,1.))*(1.-uBulut*.8);
  vec3 r=mix(g,a,uAksam); return mix(r,n,uGece);
}
vec3 sis(vec3 d){ return gok(normalize(vec3(d.x,.035,d.z))); }
// Yansımada gökyüzü ve dağların silueti birlikte görünür
uniform sampler2D uDag; float dagE(vec3 R){ return texture2D(uDag,vec2(atan(R.z,R.x)/6.28318+.5,.5)).r*.625; }
vec3 gokD(vec3 R){ vec3 c=gok(R); float el=dagE(R), m=smoothstep(.016,-.016,R.y-el)*step(.02,el); vec3 k=mix(mix(vec3(.40,.46,.47),vec3(.50,.37,.35),uAksam),vec3(.050,.062,.105),uGece); k=mix(k,sis(R),.42*clamp(1.-R.y/max(el,.01),0.,1.)); return mix(c,k,m*.9); }`
const gokDegisken = () =>
  Object.fromEntries(
    ['uT', 'uGece', 'uAksam', 'uBulut', 'uGunes', 'uGun', 'uBatim', 'uGokK', 'uDag'].map(k => [k, U[k]])
  )
// --- Gürültü ---
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const grl = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}
// Dağ sırtı: üst üste binen gürültüyle sivri tepeler verir
const sirt = (x, y) => {
  let s = 0,
    a = 0.5,
    t = 1
  for (let i = 0; i < 6; i++) {
    const n = 1 - Math.abs(grl(x, y) * 2 - 1)
    s += a * n * n * t
    t = Math.min(1, n * 1.6)
    x = x * 2.03 + 17
    y = y * 2.03 + 9
    a *= 0.5
  }
  return s
}
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export class Dunya {
  constructor(sahne, cizici) {
    this.sahne = sahne
    this.cizici = cizici
    this.kok = grupKoy(sahne)
    this.zaman = 0
    this.hedef = { gece: 0, bulut: 0, yagmur: 0 }
    this.evre = 0
    this.uzak = []
    const tl = new THREE.TextureLoader(yonetici)
    for (const [k, y] of [
      ['uGun', 'gok-parcali'],
      ['uBatim', 'gok-aksam']
    ]) {
      const t = tl.load(`${KOK}hdri/${y}.webp`)
      t.wrapS = THREE.RepeatWrapping
      t.colorSpace = THREE.NoColorSpace
      t.generateMipmaps = false
      t.minFilter = THREE.LinearFilter
      U[k].value = t
    }
    this.gunes = new THREE.DirectionalLight('#fff1dc', 4.2)
    this.gunes.castShadow = true
    this.gunes.shadow.mapSize.setScalar(mobil ? 1024 : 2048)
    this.gunes.shadow.bias = -0.0004
    this.gunes.shadow.normalBias = 0.04
    this.hemi = new THREE.HemisphereLight('#bcd3ec', '#8d7a60', 0.5)
    sahne.add(this.gunes, this.gunes.target, this.hemi)
    this.golgeAlani('dis')
    this.ortamHazir = new Promise((ok, hata) =>
      new HDRLoader(yonetici).load(
        KOK + 'hdri/gun.hdr',
        t => {
          t.mapping = THREE.EquirectangularReflectionMapping
          const p = (this.pm = new THREE.PMREMGenerator(cizici))
          // Gece ortamı: koyu lacivert kubbe + ufukta sıcak şehir ışığı
          const s = new THREE.Scene(),
            g = new THREE.Mesh(
              new THREE.SphereGeometry(10, 32, 16),
              new THREE.ShaderMaterial({
                side: THREE.BackSide,
                vertexShader:
                  'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                fragmentShader:
                  'varying vec3 v;void main(){float h=normalize(v).y;vec3 c=mix(vec3(.10,.14,.26),vec3(.02,.035,.09),smoothstep(0.,.7,h))+vec3(.5,.28,.12)*exp(-abs(h)*9.);c+=vec3(6.)*smoothstep(.992,.996,dot(normalize(v),normalize(vec3(.34,.5,-.8))));gl_FragColor=vec4(c*(h<0.?.35:1.),1.);}'
              })
            )
          s.add(g)
          derleyipYap(cizici, () => [p.fromEquirectangular(t), p.fromScene(s, 0.02)])
            .then(([gun, gece]) => {
              t.dispose()
              this.ortamGun = gun.texture
              this.ortamGece = gece.texture
              sahne.environment = this.ortamGun
              sahne.environmentRotation.y = 0.261 * Math.PI * 2
              ok()
            })
            .catch(hata)
        },
        undefined,
        hata
      )
    )
  }
  // Parçalar sırayla kurulur, aralarda sıra tarayıcıya bırakılır: açılışta ekran donmaz
  async kur() {
    this.gokyuzu()
    await this.deniz()
    await this.daglar()
    for (const parca of ['sahil', 'gokdelen', 'kuslar', 'tekneler', 'marina', 'yagmur']) {
      await nefes()
      this[parca]()
    }
    this.uzak.push(this.kus, ...this.tekne)
    this.kuruldu = true
  }
  golgeAlani(tip) {
    const c = this.gunes.shadow.camera,
      r = tip === 'dis' ? 110 : 15
    this.golgeTip = tip
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 520 })
    c.updateProjectionMatrix()
    this.gunes.target.position.set(0, tip === 'dis' ? -28 : 0, 0)
    this.gunes.shadow.needsUpdate = true
    this.yonle()
  }
  yonle() {
    const g = U.uGece.value,
      a = U.uAksam.value
    const gun = new THREE.Vector3(-0.52, 0.74, 0.48),
      bat = new THREE.Vector3(-0.5, 0.16, -0.45),
      ay = new THREE.Vector3(0.34, 0.62, -0.5)
    const y = gun.lerp(bat, a).normalize()
    if (g > 0.5) y.copy(ay).normalize()
    U.uGunes.value.copy(y)
    this.gunes.position.copy(this.gunes.target.position).addScaledVector(y, 240)
    this.gunes.target.updateMatrixWorld()
    this.gunes.shadow.needsUpdate = true
  }
  gokyuzu() {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(5200, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: gokDegisken(),
        vertexShader:
          'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: GOK + 'varying vec3 v;void main(){gl_FragColor=cik(gok(normalize(v)));}'
      })
    )
    m.renderOrder = -10
    m.frustumCulled = false
    this.kok.add(m)
    this.kubbe = m
  }
  async deniz() {
    // Döşenebilir dalga normali: rastgele yönlü sinüslerin toplamı
    const n = 256,
      d = new Uint8Array(n * n * 4),
      r = rasgele(7),
      dl = Array.from({ length: 46 }, (_, i) => {
        const f = 1 + Math.floor(r() * (2 + i * 0.5)),
          a = r() * 6.28
        return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.28, 1 / (1 + f * 0.55)]
      })
    const hc = 15,
      np = Array.from({ length: hc * hc }, (_, i) => [
        (((i % hc) + r()) / hc) * n,
        ((Math.floor(i / hc) + r()) / hc) * n
      ])
    const orgu = (x, y) => {
      const ci = Math.floor((x / n) * hc),
        cj = Math.floor((y / n) * hc)
      let a = 1e9,
        b = 1e9
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const q = np[((cj + j + hc) % hc) * hc + ((ci + i + hc) % hc)]
          let dx = Math.abs(q[0] - x),
            dy = Math.abs(q[1] - y)
          if (dx > n / 2) dx = n - dx
          if (dy > n / 2) dy = n - dy
          const e = Math.hypot(dx, dy)
          if (e < a) {
            b = a
            a = e
          } else if (e < b) b = e
        }
      return (b - a) / (n / hc)
    }
    for (let y = 0; y < n; y++) {
      if (y % 4 === 0) await araVer()
      for (let x = 0; x < n; x++) {
        let a = 0,
          b = 0,
          h = 0
        for (const [i, j, f, g] of dl) {
          const q = ((i * x + j * y) / n) * 6.2832 + f,
            c = Math.cos(q) * g
          a += c * i
          b += c * j
          h += Math.sin(q) * g
        }
        const k = (y * n + x) * 4
        d[k] = 128 + a * 5
        d[k + 1] = 128 + b * 5
        d[k + 2] = Math.max(0, Math.min(255, 128 + h * 44))
        d[k + 3] = Math.min(255, orgu(x, y) * 255)
      }
    }
    const t = new THREE.DataTexture(d, n, n)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 8
    t.needsUpdate = true
    U.uDalga.value = t
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(11000, 9000, 1, 1).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { ...gokDegisken(), uDalga: U.uDalga },
        vertexShader:
          'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:
          GOK +
          /* glsl */ `uniform sampler2D uDalga;varying vec3 w;
      // Su çizgisi: kumsalın denizle buluştuğu yer
      float kiyi(vec2 p){return -82.+sin(p.x*.012)*14.+sin(p.x*.031+1.)*6.;}
      void main(){ vec3 V=cameraPosition-w; float u=length(V); V/=u; vec2 p=w.xz;
        vec4 d1=texture2D(uDalga,p*.011+uT*vec2(.008,.012)), d2=texture2D(uDalga,p.yx*.037-uT*vec2(.017,.010)), d3=texture2D(uDalga,p*.0021+uT*.0021); float ya=1.-smoothstep(60.,420.,u); vec2 d4=texture2D(uDalga,p*.12+uT*vec2(.021,-.017)).xy-.5;
        float ruz=smoothstep(.30,.72,texture2D(uDalga,p*.00055+uT*.0005).z), yk=(d1.z-.5)*.7+(d2.z-.5)*.3+(d3.z-.5)*.7;
        vec2 a=d1.xy+d2.xy+d3.xy*1.4-1.7+d4*.9*ya; float g=mix(.55,.16,smoothstep(150.,2600.,u))*mix(.62,1.2,ruz); vec3 n=normalize(vec3(a.x*g,1.,a.y*g));
        float f=.02+.98*pow(1.-max(dot(n,V),0.),5.); vec3 r=reflect(-V,n); r.y=abs(r.y)+.02; float s=p.y-kiyi(p);
        float isik=mix(1.,.22,uGece)*mix(1.,.62,uAksam);
        vec3 derin=mix(vec3(.015,.15,.26),vec3(.05,.42,.47),smoothstep(-250.,-26.,s)); derin=mix(derin,vec3(.36,.62,.58),smoothstep(-44.,-4.,s)*.75); derin+=vec3(.01,.07,.07)*max(yk,0.)*1.6*(1.-smoothstep(900.,2600.,u)); derin*=isik; derin=mix(derin,derin*.8+vec3(.05),uBulut*(1.-uGece));
        vec3 c=mix(derin,gokD(r),clamp(f*.94,0.,1.));
        // Güneş ve ay parıltısı
        vec3 is=uGece>.5?normalize(vec3(.34,.34,-.88)):uGunes; float q=max(dot(r,is),0.); vec3 gr=mix(mix(vec3(1.,.95,.85),vec3(1.,.62,.3),uAksam),vec3(.80,.86,1.),uGece);
        c+=gr*(pow(q,460.)*mix(2.9,.75,uGece)+pow(q,40.)*.17)*(uGokK>1.01?.12:1.)*(1.-uBulut*.85)*(1.-smoothstep(.22,.62,V.y));
        // Gece: karşı kıyının ışıkları suda uzun sütunlar halinde titrer
        if(uGece>.01){ float az=atan(r.x,-r.z)*150., id=floor(az); float li=step(.42,hs(vec3(id,3.,7.)))*smoothstep(.5,.08,abs(fract(az)-.5))*exp(-max(r.y-.02,0.)*15.)*step(.02,dagE(r)); c+=mix(vec3(1.,.56,.24),vec3(1.,.82,.56),hs(vec3(id,9.,1.)))*li*uGece*.62*smoothstep(-150.,-520.,p.y); }
        // Köpük: kıyıya yürüyen üç dalga sırtı, arkasında dağılan dantel ve kumsalda çekilen su
        if(s>-90.){ float ob=1.-smoothstep(.03,.30,texture2D(uDalga,p*.062+(d3.xy-.5)*.10).a), oi=1.-smoothstep(.04,.34,texture2D(uDalga,p*.027-uT*.003).a), bz=(d3.z-.5)*22.+(d1.z-.5)*7., kop=0.;
          for(int i=0;i<3;i++){ float t=fract(uT*.042+float(i)/3.), y=mix(-58.,-3.,t)+bz*(1.-t*.6), e=s-y, gu=smoothstep(.04,.42,t)*(1.-smoothstep(.90,1.,t)); kop+=gu*(smoothstep(-1.2-2.6*t,-.2,e)*(1.-smoothstep(.0,.8,e))*(.5+.5*ob)+smoothstep(-20.*t-2.,-.8,e)*(1.-step(0.,e))*ob*.55*t); }
          float yi=s+3.+2.6*sin(uT*.40+p.x*.017)+bz*.22; kop+=smoothstep(-2.6,-.2,yi)*(.42+.58*ob)+smoothstep(-20.,-1.,yi)*oi*.32; c=mix(c,vec3(.95,.97,.96)*mix(1.,.20,uGece)*mix(vec3(1.),vec3(1.,.86,.78),uAksam),clamp(kop,0.,.92)); }
        c+=vec3(.75)*smoothstep(.40,.56,yk)*ruz*.22*(1.-smoothstep(300.,1500.,u))*isik;
        c=mix(c,sis(-V),smoothstep(900.,4700.,u)*.92); gl_FragColor=cik(c);} `
      })
    )
    m.position.set(0, DENIZ + 2.2, -4450)
    this.kok.add(m)
  }
  async daglar() {
    const nx = mobil ? 240 : 400,
      nz = mobil ? 150 : 250,
      g = new THREE.PlaneGeometry(8200, 4400, nx, nz).rotateX(-Math.PI / 2)
    g.translate(-1100, 0, -2500)
    const p = g.attributes.position
    // Bükülmüş sırt gürültüsü: sivri kuleler yerine uzun omuzlar ve vadiler
    const boy = (x, z) => {
      const e = (grl(x * 0.0022, z * 0.0022) - 0.5) * 420,
        sol = -(x + 980 + (z + 900) * -0.12) + e,
        arka = -(z + 2350 + Math.max(0, x + 300) * 0.55) + e,
        d = Math.max(sol, arka)
      if (d < 0) return [-1, d]
      const bx = (grl(x * 0.0011 + 9, z * 0.0011) - 0.5) * 620,
        bz = (grl(x * 0.0011, z * 0.0011 + 21) - 0.5) * 620
      let s = 0,
        a = 0.56,
        f = 0.00072,
        t = 1
      for (let i = 0; i < 7; i++) {
        const n = 1 - Math.abs(grl((x + bx) * f + 3 + i * 17, (z + bz) * f + 7 + i * 9) * 2 - 1),
          q = i < 2 ? n : n * n
        s += a * q * t
        t = Math.min(1, 0.35 + q * 0.9)
        f *= 2.07
        a *= 0.47
      }
      return [ss(0, 1500, d) ** 1.15 * (0.42 + 0.58 * ss(1900, -600, x)) * (0.25 + s) * 960 + ss(0, 120, d) * 12, d]
    }
    this.dagBoy = boy
    {
      const ns = 256,
        v = new Uint8Array(ns * 4)
      for (let i = 0; i < ns; i++) {
        if (i % 8 === 0) await araVer()
        const a = (i / ns) * 2 * Math.PI - Math.PI,
          cx = Math.cos(a),
          cz = Math.sin(a)
        let m = 0
        for (let u = 300; u < 5000; u *= 1.09) {
          const x = cx * u,
            z = cz * u
          if (x < -5000 || x > 2900 || z < -4600 || z > -320) continue
          const y = DENIZ + boy(x, z)[0] + 45
          if (y > -57) m = Math.max(m, y / Math.hypot(u, y))
        }
        v[i * 4] = Math.min(255, m * 1.6 * 255)
      }
      const t = new THREE.DataTexture(v, ns, 1)
      t.wrapS = THREE.RepeatWrapping
      t.minFilter = t.magFilter = THREE.LinearFilter
      t.needsUpdate = true
      U.uDag.value = t
    }
    for (let i = 0; i < p.count; i++) {
      if (i % 256 === 0) await araVer()
      const [y] = boy(p.getX(i), p.getZ(i))
      p.setY(i, y < 0 ? -130 : DENIZ + y)
    }

    // Şehrin arkasında alçak Toros etekleri
    const g2 = new THREE.PlaneGeometry(9000, 2600, mobil ? 110 : 180, 50).rotateX(-Math.PI / 2)
    g2.translate(0, 0, 1900)
    const p2 = g2.attributes.position
    for (let i = 0; i < p2.count; i++) {
      if (i % 256 === 0) await araVer()
      const x = p2.getX(i),
        z = p2.getZ(i)
      p2.setY(
        i,
        -104 +
          ss(640, 2300, z + (grl(x * 0.003, z * 0.003) - 0.5) * 300) *
            (90 + sirt(x * 0.0011 + 40, z * 0.0011 + 3) * 620)
      )
    }
    await nefes()
    g2.computeVertexNormals()
    await nefes()
    g.computeVertexNormals()
    await nefes()
    const tas = new THREE.TextureLoader(yonetici).load(KOK + 'textures/aerial_rocks_02_diff.webp')
    tas.wrapS = tas.wrapT = THREE.RepeatWrapping
    tas.anisotropy = 8
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...gokDegisken(), uTas: { value: tas } },
        vertexShader:
          'varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
        fragmentShader:
          GOK +
          /* glsl */ `uniform sampler2D uTas;varying vec3 w,n;void main(){
        float h=w.y+103.; if(h<1.) discard; vec3 N=normalize(n);
        // Üç ölçekte doku kabartması: yarıklar ve taş katmanları
        vec2 k1=vec2(w.x+w.z*.35,w.y*1.3+w.z)*.0017, k2=w.xz*.0075+w.y*.003; float e1=.004; vec3 t=texture2D(uTas,k1).rgb, t2=texture2D(uTas,k2).rgb;
        vec2 b1=vec2(texture2D(uTas,k1+vec2(e1,0.)).g-t.g,texture2D(uTas,k1+vec2(0.,e1)).g-t.g), b2=vec2(texture2D(uTas,k2+vec2(e1,0.)).g-t2.g,texture2D(uTas,k2+vec2(0.,e1)).g-t2.g);
        float mes=length(w-cameraPosition), ya=1.-smoothstep(700.,3000.,mes); N=normalize(N-vec3(b1.x*2.6+b2.x*1.5*ya,0.,b1.y*2.6+b2.y*1.5*ya));
        float eg=smoothstep(.46,.72,N.y); vec3 orman=mix(vec3(.065,.115,.055),vec3(.16,.205,.095),smoothstep(.2,.7,t2.g))*1.15, kaya=mix(vec3(.40,.37,.335),vec3(.62,.585,.535),t.r)*(.62+t2.r*.75);
        vec3 c=mix(kaya,orman,eg*smoothstep(640.,250.,h+t.r*240.)); c=mix(c,vec3(.80,.75,.66),smoothstep(9.,3.,h));
        c=mix(c,vec3(.93,.95,.98),smoothstep(690.,860.,h+t2.g*150.-60.)*smoothstep(.42,.68,N.y));
        float dif=max(dot(N,uGunes),0.); vec3 gr=mix(vec3(1.25,1.16,1.),vec3(1.2,.6,.35),uAksam); vec3 ci=c*(gr*dif*(1.-uBulut*.65)+vec3(.34,.42,.55)*(.55+.45*N.y)); ci=mix(ci,c*vec3(.10,.14,.24)*(.6+dif*1.8),uGece);
        // Karşı kıyının gece ışıkları
        vec2 q=w.xz/17.; float l=step(.80,hs(vec3(floor(q),2.)))*smoothstep(.34,.0,length(fract(q)-.5))*smoothstep(120.,8.,h); ci+=l*mix(vec3(1.,.62,.28),vec3(1.,.86,.62),hs(vec3(floor(q),9.)))*uGece*1.7;
        vec3 V=w-cameraPosition; float u=length(V); float s=1.-exp(-pow(u*.00030,1.25)); s=mix(s,min(1.,s*1.35),uBulut); ci=mix(ci,sis(V/u)*mix(1.,.85,uGece),clamp(s*(1.-h*.00045),0.,.93)); gl_FragColor=cik(pow(ci,vec3(.82)));}`
      })
    )
    // Dağın eteğinde karşı kıyı: oteller ve apartmanlar
    const r = rasgele(77),
      l = [],
      o = new THREE.Object3D()
    for (let i = 0; i < 26000 && l.length < (mobil ? 1200 : 3400); i++) {
      const x = -4200 + r() * 6600,
        z = -3900 + r() * 3700,
        [y, d] = this.dagBoy(x, z)
      if (d < 12 || d > 270 || y > 80 || grl(x * 0.004, z * 0.004) < 0.36) continue
      l.push([x, DENIZ + y, z, r()])
    }
    const ks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ roughness: 0.9, color: '#ffffff', defines: { STANDARD: '', HAVASIZ: '' } }),
      l.length
    )
    ks.material.onBeforeCompile = s => {
      s.uniforms.uGece = U.uGece
      s.uniforms.uAksam = U.uAksam
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wY;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nwY=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;'
        )
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wY;uniform float uGece,uAksam;')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat kt=step(.45,fract(wY.y/3.6))*step(.35,fract((wY.x+wY.z)/5.)); vec3 dn=normalize(cross(dFdx(wY),dFdy(wY))); float cat=step(.7,abs(dn.y)); diffuseColor.rgb*=1.-.38*kt*(1.-cat); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.17,.10),cat*step(.35,fract(vColor.r*91.7))); diffuseColor.rgb*=.72+.28*smoothstep(0.,14.,wY.y+100.);'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=kt*uGece*vec3(1.,.62,.3)*step(.45,fract(sin(dot(floor(vec2((wY.x+wY.z)/5.,wY.y/3.6)),vec2(12.9,78.2)))*43758.5))*1.6;'
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=mix(outgoingLight,mix(mix(vec3(.30,.38,.47),vec3(.46,.28,.24),uAksam),vec3(.012,.018,.04),uGece),clamp(length(vViewPosition)*.00015,0.,.52));\n#include <opaque_fragment>'
        )
    }
    l.forEach(([x, y, z, q], i) => {
      o.position.set(x, y - 4, z)
      o.rotation.y = q * 6
      o.scale.set(9 + q * 12, 6 + ((q * 97) % 1) ** 5 * 26, 8 + ((q * 31) % 1) * 8)
      o.updateMatrix()
      ks.setMatrixAt(i, o.matrix)
      ks.setColorAt(
        i,
        new THREE.Color().setHSL(0.055 + ((q * 53) % 1) * 0.06, 0.24 + ((q * 29) % 1) * 0.2, 0.4 + ((q * 13) % 1) * 0.3)
      )
    })
    ks.frustumCulled = false
    this.kok.add(m, new THREE.Mesh(g2, m.material), ks)
    this.uzak.push(m, ks)
  }
  sahil() {
    const r = rasgele(42),
      W = 1400,
      Z0 = -120,
      Z1 = 580
    // Zemin haritası: kum, yürüyüş yolu, parklar, caddeler ve kule meydanı
    const t = tuval(2048, 1024, (c, w, h) => {
      const s = w / W,
        X = x => (x + W / 2) * s,
        Y = z => (z - Z0) * (h / (Z1 - Z0)),
        sy = h / (Z1 - Z0),
        kiyi = x => -92 + Math.sin(x * 0.012) * 14 + Math.sin(x * 0.031 + 1) * 6
      c.fillStyle = '#71804f'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = `rgba(${60 + r() * 60},${80 + r() * 50},${40 + r() * 25},.25)`
        c.beginPath()
        c.arc(r() * w, r() * h, 2 + r() * 9, 0, 7)
        c.fill()
      }
      const yol = (g, renk, kay) => {
        c.strokeStyle = renk
        c.lineWidth = g * sy
        c.beginPath()
        for (let x = -W / 2; x <= W / 2; x += 10) c.lineTo(X(x), Y(kiyi(x) + kay))
        c.stroke()
      }
      yol(34, '#e3d0a6', 6)
      yol(8, '#cdb58d', 22)
      yol(7, '#d9cfbd', 29)
      yol(13, '#4c4d50', 41)
      yol(0.4, '#e9e2c8', 41)
      for (const z of [70, 190, 320, 450]) {
        c.fillStyle = '#505154'
        c.fillRect(0, Y(z - 6), w, 12 * sy)
        c.fillStyle = '#d8d2bb'
        for (let x = 0; x < w; x += 16) c.fillRect(x, Y(z) - 0.5, 8, 1.1)
      }
      for (const x of [-560, -420, -280, -130, 130, 280, 420, 560]) {
        c.fillStyle = '#505154'
        c.fillRect(X(x - 5), Y(-48), 10 * s, h)
        c.fillStyle = '#d8d2bb'
        for (let y = Y(-40); y < h; y += 16) c.fillRect(X(x) - 0.5, y, 1.1, 8)
      }
      c.fillStyle = '#d9cbb2'
      c.beginPath()
      c.ellipse(X(0), Y(6), 62 * s, 52 * sy, 0, 0, 7)
      c.fill()
      for (const [R, k] of [
        [60, '#a98a63'],
        [50, '#22324a'],
        [40, '#a98a63'],
        [31, '#efe6d5']
      ]) {
        c.strokeStyle = k
        c.lineWidth = 2.2
        c.beginPath()
        c.ellipse(X(0), Y(6), R * s, R * 0.84 * sy, 0, 0, 7)
        c.stroke()
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283
        c.strokeStyle = 'rgba(169,138,99,.7)'
        c.lineWidth = 1.4
        c.beginPath()
        c.moveTo(X(Math.cos(a) * 31), Y(6 + Math.sin(a) * 26))
        c.lineTo(X(Math.cos(a) * 60), Y(6 + Math.sin(a) * 50))
        c.stroke()
      }
      c.fillStyle = '#d9cbb2'
      c.fillRect(X(-9), Y(50), 18 * s, 22 * sy)
    })
    const g = new THREE.PlaneGeometry(W, Z1 - Z0, 140, 60).rotateX(-Math.PI / 2)
    g.translate(0, 0, (Z0 + Z1) / 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const k = -92 + Math.sin(p.getX(i) * 0.012) * 14 + Math.sin(p.getX(i) * 0.031 + 1) * 6,
        d = p.getZ(i) - k
      p.setY(i, ZEMIN - (1 - ss(-14, 24, d)) * 3.4 + ss(330, 590, p.getZ(i)) * 18 * grl(p.getX(i) * 0.01, 3))
    }
    g.computeVertexNormals()
    const zm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })
    zm.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 wZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nwZ=position.xz;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 wZ;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        { vec3 k=diffuseColor.rgb; float ye=smoothstep(.0,.05,k.g-k.r); float a=bg(wZ*.045)*.6+bg(wZ*.19+7.)*.4, b=bg(wZ*1.3)*.5+bg(wZ*4.1)*.5, uz=1.-smoothstep(60.,320.,length(vViewPosition));
          vec3 cim=mix(vec3(.060,.098,.030),vec3(.150,.185,.062),a)*(.72+.56*mix(.5,b,uz)); cim*=1.-.10*step(.5,fract((wZ.x+wZ.y)/9.)); diffuseColor.rgb=mix(k*(.90+.20*mix(.5,b,uz))*(.94+.12*a),cim,ye); islak=1.-smoothstep(-1.,8.,wZ.y+82.-sin(wZ.x*.012)*14.-sin(wZ.x*.031+1.)*6.+(a-.5)*7.); diffuseColor.rgb*=1.-.42*islak; }`
        )
        .replace('#include <common>', '#include <common>\nfloat islak;')
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,islak);'
        )
    }
    const z = new THREE.Mesh(g, zm)
    z.receiveShadow = true
    this.kok.add(z)
    const yan = new THREE.Mesh(
      new THREE.PlaneGeometry(9000, 2200).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#4f5e33', roughness: 1 })
    )
    yan.position.set(0, ZEMIN - 0.6, 1180)
    this.kok.add(yan)
    // Şehir: örneklenmiş binalar, pencereler shader ile
    const bn = [],
      o = new THREE.Object3D(),
      renk = ['#f3ede1', '#e8dcc8', '#efe3d0', '#d9c8ae', '#f7f3ea', '#cdb79a']
    for (let bx = -660; bx < 660; bx += 26)
      for (let bz = -22; bz < 560; bz += 26) {
        if (Math.abs(bx) < 92 && bz < 120) continue
        if (
          [-560, -420, -280, -130, 130, 280, 420, 560].some(v => Math.abs(bx - v) < 14) ||
          [70, 190, 320, 450].some(v => Math.abs(bz - v) < 15) ||
          r() < 0.2
        )
          continue
        if (Math.abs(bx) < 62) continue // kameranın geldiği bulvar açık kalır
        bn.push([
          bx + (r() - 0.5) * 6,
          bz + (r() - 0.5) * 6,
          11 + r() * 7,
          10 + r() ** 2.6 * 34 + Math.min(14, Math.abs(bx) * 0.02),
          11 + r() * 7,
          renk[Math.floor(r() * 6)],
          (r() - 0.5) * 0.06
        ])
      }
    const mt = new THREE.MeshStandardMaterial({ roughness: 0.85 })
    mt.onBeforeCompile = s => {
      s.uniforms.uGece = U.uGece
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wY;varying vec3 nY;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nwY=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;nY=normal;'
        )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nfloat camP;varying vec3 wY;varying vec3 nY;uniform float uGece;float hb(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}'
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float yan=step(abs(nY.y),.5); float u=abs(nY.x)>.5?wY.z:wY.x; vec2 q=vec2(u/3.2,(wY.y+100.)/3.3); vec2 f=fract(q); float pn=step(.14,f.x)*step(f.x,.86)*step(.10,f.y)*step(f.y,.80)*yan; pn*=.35+.65*step(.03,abs(f.x-.5)); float bal=step(f.y,.16)*yan;
        float uz=1.-smoothstep(180.,420.,length(vViewPosition)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.15,.20),vec3(.30,.38,.44),hb(vec3(floor(q),3.))),pn*mix(.45,.85,uz)); diffuseColor.rgb*=mix(1.,.62,smoothstep(.62,1.,f.y)*yan); if(nY.y>.5) diffuseColor.rgb*=vec3(.78,.62,.5); { float gol=max(smoothstep(.70,.80,f.y),smoothstep(.20,.14,f.x))*pn; diffuseColor.rgb*=1.-.55*gol; float kr=yan*step(f.y,.36)*step(.05,f.y)*uz; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.17,.19),kr*max(step(.33,f.y),step(.80,fract(u*3.4)))*.75); camP=pn*(1.-kr*.6); } float yk=step(.52,hb(vec3(floor(q),floor(wY.x/14.))))*pn;`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,camP);'
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.35,camP);'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=yk*uGece*mix(vec3(1.,.55,.2),vec3(1.,.8,.5),hb(vec3(floor(q),1.)))*1.1;'
        )
    }
    const kb = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      im = new THREE.InstancedMesh(kb, mt, bn.length),
      ds = [],
      dam = []
    bn.forEach(([x, z, w, h, d, k, a], i) => {
      const n = Math.max(3, Math.round(h / 3.3)),
        H = n * 3.3,
        yon = (i * 7) % 3
      o.position.set(x, ZEMIN - 0.4, z)
      o.rotation.y = a
      o.scale.set(w, H + 0.4, d)
      o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
      im.setColorAt(i, new THREE.Color(k))
      // Her katta gerçek balkon döşemesi, çatıda kaçış katı, su deposu ve güneş panelleri
      for (let q = 1; q <= n; q++)
        ds.push([
          x,
          ZEMIN + q * 3.3 - 0.25,
          z,
          w + (q === n ? 0.7 : yon === 1 ? 0.5 : 2.3),
          q === n ? 0.55 : 0.24,
          d + (q === n ? 0.7 : yon === 0 ? 0.5 : 2.3),
          a
        ])
      dam.push([x, ZEMIN + H + 0.2, z, w * 0.46, 2.9, d * 0.42, a, '#efe9dd'])
      for (let q = 0; q < 2; q++)
        dam.push(
          [x + (q ? -1 : 1) * w * 0.34, ZEMIN + H + 0.3, z + d * 0.3, w * 0.2, 0.5, 1.7, a, '#1d2b40'],
          [x + (q ? -1 : 1) * w * 0.34, ZEMIN + H + 0.3, z + d * 0.3 - 1.3, 1.1, 1.3, 0.8, a, '#f4f4f2']
        )
    })
    const koy = (l, m, renkli) => {
      const q = new THREE.InstancedMesh(kb, m, l.length)
      l.forEach(([x, y, z, w, h, d, a, c], i) => {
        o.position.set(x, y, z)
        o.rotation.set(0, a, 0)
        o.scale.set(w, h, d)
        o.updateMatrix()
        q.setMatrixAt(i, o.matrix)
        if (renkli) q.setColorAt(i, new THREE.Color(c))
      })
      this.kok.add(q)
      return q
    }
    this.kok.add(im)
    koy(ds, new THREE.MeshStandardMaterial({ color: '#f2ece1', roughness: 0.8 }))
    koy(dam, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 1)
    // Yollarda akan trafik: konum ve yön vertex shader'da hesaplanır, geceleri farlar yanar
    {
      const kasa = (w, h, d, x, y, z, k) => {
        const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z),
          n = g.attributes.position.count
        g.setAttribute('par', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1))
        return g
      }
      const gv = kasa(4.4, 0.62, 1.8, 0, 0.62, 0, 0),
        kb = kasa(2.3, 0.56, 1.56, -0.15, 1.2, 0, 1),
        gp = kb.attributes.position
      for (let i = 0; i < gp.count; i++) if (gp.getY(i) > 1.3) gp.setX(i, gp.getX(i) * 0.72 - 0.1)
      kb.computeVertexNormals()
      const g = mergeGeometries([
          gv,
          kb,
          kasa(0.05, 0.2, 1.5, 2.22, 0.68, 0, 2),
          kasa(0.05, 0.16, 1.5, -2.22, 0.74, 0, 3),
          ...[-1.35, 1.35].flatMap(x => [-1, 1].map(z => kasa(0.66, 0.6, 0.2, x, 0.3, z * 0.84, 1)))
        ]),
        n = mobil ? 90 : 210,
        yol = new Float32Array(n * 4),
        rk = new Float32Array(n * 3),
        ark = ['#f2f2f0', '#15181d', '#8d949c', '#b9bec4', '#22324a', '#7d2a22', '#e9e4d8'].map(c => new THREE.Color(c))
      for (let i = 0; i < n; i++) {
        const q = r(),
          y = r() < 0.5 ? -1 : 1,
          h = (8 + r() * 7) * y,
          c = ark[Math.floor(r() * 7)]
        if (q < 0.34) yol.set([r() * 1300, y * 2.8, h, 0], i * 4)
        else if (q < 0.74) yol.set([r() * 1300, [70, 190, 320, 450][Math.floor(r() * 4)] + y * 2.8, h, 1], i * 4)
        else yol.set([r() * 520, [-280, -130, 130, 280][Math.floor(r() * 4)] - y * 2.6, h, 2], i * 4)
        rk.set([c.r, c.g, c.b], i * 3)
      }
      const ig = new THREE.InstancedBufferGeometry()
      ig.index = g.index
      for (const k in g.attributes) ig.setAttribute(k, g.attributes[k])
      ig.setAttribute('yol', new THREE.InstancedBufferAttribute(yol, 4))
      ig.setAttribute('rk', new THREE.InstancedBufferAttribute(rk, 3))
      ig.instanceCount = n
      const m = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.3 })
      m.onBeforeCompile = s => {
        s.uniforms.uT = U.uT
        s.uniforms.uGece = U.uGece
        s.uniforms.uAksam = U.uAksam
        s.vertexShader = s.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
          uniform float uT; attribute vec4 yol; attribute vec3 rk; attribute float par; varying float vPar; varying vec3 vRk;
          vec3 arYer(out float ac){ float u=uT*yol.z; if(yol.w>1.5){ ac=yol.z>0.?-1.5708:1.5708; return vec3(yol.y,${(ZEMIN + 0.1).toFixed(2)},mod(yol.x+u,520.)-30.); } float x=mod(yol.x+u,1300.)-650.; ac=yol.z>0.?0.:3.14159; if(yol.w>.5) return vec3(x,${(ZEMIN + 0.1).toFixed(2)},yol.y); ac-=atan(cos(x*.012)*.168+cos(x*.031+1.)*.186); return vec3(x,${(ZEMIN + 0.1).toFixed(2)},-51.+sin(x*.012)*14.+sin(x*.031+1.)*6.+yol.y); }`
          )
          .replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>\n float ac; vec3 yr=arYer(ac); mat3 dn=mat3(cos(ac),0.,-sin(ac),0.,1.,0.,sin(ac),0.,cos(ac)); objectNormal=dn*objectNormal; vPar=par; vRk=rk;'
          )
          .replace('#include <begin_vertex>', 'vec3 transformed=dn*position+yr;')
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform float uGece,uAksam; varying float vPar; varying vec3 vRk;'
          )
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n diffuseColor.rgb=vPar<.5?vRk:vPar<1.5?vec3(.02,.025,.03):vPar<2.5?vec3(.9):vec3(.35,.02,.02);'
          )
          .replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n float yn=max(uGece,uAksam*.5); if(vPar>2.5) totalEmissiveRadiance+=vec3(3.4,.16,.08)*yn; else if(vPar>1.5) totalEmissiveRadiance+=vec3(7.,6.,4.4)*yn;'
          )
      }
      const q = (this.trafik = new THREE.Mesh(ig, m))
      q.frustumCulled = false
      this.kok.add(q)
    }
    // Ağaçlar ve palmiyeler, rüzgârda sallanır
    const ruzgar = m => {
      m.onBeforeCompile = s => {
        s.uniforms.uT = U.uT
        s.fragmentShader = s.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'
        )
        s.vertexShader =
          'uniform float uT;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `vec3 transformed=position; vec4 yp=instanceMatrix*vec4(0.,0.,0.,1.); float yk=max(position.y-.15,0.); transformed.x+=sin(uT*1.4+yp.x*.3+position.y*3.)*.045*yk; transformed.z+=cos(uT*1.1+yp.z*.3+position.x*4.)*.035*yk;`
          )
      }
      return m
    }
    const cim = rasgele(19),
      yaprakT = tuval(512, 256, (c, w, h) => {
        c.clearRect(0, 0, w, h)
        const ob = Array.from({ length: 19 }, (_, i) => {
          const a = i * 2.4,
            q = Math.sqrt((i + 0.4) / 19) * 88
          return [128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 20 + cim() * 15]
        })
        for (let i = 0; i < 1900; i++) {
          const [ox, oy, or] = ob[Math.floor(cim() * 19)],
            a = cim() * 6.283,
            q = Math.sqrt(cim()) * or,
            x = ox + Math.cos(a) * q,
            y = oy + Math.sin(a) * q,
            ic = 1 - Math.min(1, q / or),
            ust = 1 - (oy + Math.sin(a) * q) / h
          c.save()
          c.translate(x, y)
          c.rotate(cim() * 6.3)
          c.fillStyle = `hsl(${80 + cim() * 30},${30 + cim() * 20}%,${11 + cim() * 14 + ust * 19 + ic * 7}%)`
          c.beginPath()
          c.ellipse(0, 0, 5 + cim() * 4, 2.1 + cim() * 1.5, 0, 0, 7)
          c.fill()
          c.restore()
        }
        for (let y = 4; y < 252; y += 5)
          for (const s of [-1, 1]) {
            const t = y / 256,
              b = 104 * Math.sin(Math.min(1, t * 1.25 + 0.16) * 2.75) + 8
            c.strokeStyle = `hsl(${84 + cim() * 22},${28 + cim() * 14}%,${17 + cim() * 19}%)`
            c.lineWidth = 3.6
            c.beginPath()
            c.moveTo(384, 256 - y)
            c.quadraticCurveTo(384 + s * b * 0.6, 256 - y - 14, 384 + s * b, 256 - y + 16 - cim() * 14)
            c.stroke()
          }
        c.strokeStyle = '#8b7355'
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(384, 256)
        c.lineTo(384, 4)
        c.stroke()
      })
    yaprakT.anisotropy = 8
    this.yaprakM = o =>
      ruzgar(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          map: yaprakT,
          alphaTest: 0.3,
          alphaToCoverage: true,
          roughness: 0.8,
          side: 2,
          ...o
        })
      )
    const sade = (g, renk, nrm) => {
      const p = g.attributes.position,
        c = new Float32Array(p.count * 3),
        n = g.attributes.normal
      for (let i = 0; i < p.count; i++) {
        c.set(renk(p.getX(i), p.getY(i), p.getZ(i)), i * 3)
        if (nrm) {
          const v = nrm(p.getX(i), p.getY(i), p.getZ(i)),
            u = Math.hypot(...v) || 1
          n.setXYZ(i, v[0] / u, v[1] / u, v[2] / u)
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3))
      return g
    }
    this.sade = sade
    // Gövde, dokunun dolu bir noktasını okur
    const govde = (a, b, h, y) => {
      const g = new THREE.CylinderGeometry(a, b, h, 7).translate(0, y, 0),
        u = g.attributes.uv
      for (let i = 0; i < u.count; i++) u.setXY(i, 0.75, 0.5)
      return sade(g, () => [1.05, 1, 0.95])
    }
    const yk = []
    for (let i = 0; i < (mobil ? 14 : 25); i++) {
      const a = i * 2.4,
        v = 1 - ((i + 0.5) / (mobil ? 14 : 25)) * 1.75,
        q = Math.sqrt(Math.max(0, 1 - v * v)) * 0.27,
        b = 0.32 + (i % 4) * 0.045,
        g = new THREE.PlaneGeometry(b, b),
        u = g.attributes.uv
      for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * 0.5)
      g.rotateX((cim() - 0.5) * 1.6)
        .rotateY(a * 1.7)
        .translate(Math.cos(a) * q, 0.68 + v * 0.2, Math.sin(a) * q)
      yk.push(
        sade(
          g,
          (x, y) => {
            const k = 0.62 + (y - 0.4) * 1.05
            return [k, k, k]
          },
          (x, y, z) => [x, y - 0.55, z]
        )
      )
    }
    const agac = mergeGeometries([govde(0.018, 0.034, 0.52, 0.26), ...yk])
    const yap = []
    for (let i = 0; i < 13; i++) {
      const g = new THREE.PlaneGeometry(0.2, 0.52, 2, 5).translate(0, 0.26, 0),
        p = g.attributes.position,
        u = g.attributes.uv,
        dus = i % 3
      for (let j = 0; j < p.count; j++) {
        const y = p.getY(j),
          t = y / 0.52,
          x = p.getX(j)
        u.setX(j, 0.5 + u.getX(j) * 0.5)
        p.setXYZ(j, x, 0.94 + t * (0.2 - dus * 0.07) - t * t * (0.3 + dus * 0.1) - Math.abs(x) * 0.38, y * 0.84)
      }
      g.rotateY((i / 13) * 6.283 + dus * 0.2)
      yap.push(
        sade(
          g,
          () => [1.12, 1.2, 0.95],
          (x, y, z) => [x * 0.5, 1, z * 0.5]
        )
      )
    }
    const palm = mergeGeometries([govde(0.014, 0.024, 0.96, 0.47), ...yap])
    const yerler = [],
      py = []
    for (let i = 0; i < (mobil ? 700 : 1500); i++) {
      const x = (r() - 0.5) * 1300,
        z = -45 + r() * 560
      if (
        Math.hypot(x, (z - 6) * 1.2) < 66 ||
        [-560, -420, -280, -130, 130, 280, 420, 560].some(v => Math.abs(x - v) < 7) ||
        [70, 190, 320, 450].some(v => Math.abs(z - v) < 8) ||
        (Math.abs(x) < 14 && z > 40) ||
        bn.some(b => Math.abs(b[0] - x) < b[2] / 2 + 3 && Math.abs(b[1] - z) < b[4] / 2 + 3)
      )
        continue
      yerler.push([x, z, 7 + r() * 7])
    }
    for (let x = -680; x < 680; x += 9)
      py.push([x, -92 + Math.sin(x * 0.012) * 14 + Math.sin(x * 0.031 + 1) * 6 + 34 + r() * 2, 9 + r() * 4])
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283
      if (Math.abs(Math.cos(a)) < 0.2 && Math.sin(a) > 0) continue
      py.push([Math.cos(a) * 56, 6 + Math.sin(a) * 46, 11])
    }
    for (let z = 64; z < 470; z += 13) py.push([-20, z, 10 + r() * 2], [20, z, 10 + r() * 2])
    for (const [g, l] of [
      [agac, yerler],
      [palm, py]
    ]) {
      const m = new THREE.InstancedMesh(g, this.yaprakM(), l.length)
      l.forEach(([x, z, s], i) => {
        o.position.set(x, ZEMIN - 0.2, z)
        o.rotation.set(0, r() * 6.28, 0)
        o.scale.setScalar(s)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.setColorAt(i, new THREE.Color().setHSL(0.11 + r() * 0.14, 0.34, 0.5 + r() * 0.34))
      })
      m.castShadow = true
      this.kok.add(m)
    }
    // Cadde lambaları (geceleri parlar)
    const ln = []
    for (const z of [64, 184, 314, 444]) for (let x = -640; x < 640; x += 24) ln.push(x, ZEMIN + 6, z)
    for (let x = -680; x < 680; x += 14)
      ln.push(x, ZEMIN + 5, -92 + Math.sin(x * 0.012) * 14 + Math.sin(x * 0.031 + 1) * 6 + 33)
    for (let z = 70; z < 560; z += 18) ln.push(-12, ZEMIN + 6, z, 12, ZEMIN + 6, z)
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3))
    this.lamba = new THREE.Points(
      pg,
      new THREE.PointsMaterial({
        size: 5,
        color: '#ffc27a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        map: tuval(64, 64, c => {
          const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
          g.addColorStop(0, '#fff')
          g.addColorStop(0.2, 'rgba(255,255,255,.6)')
          g.addColorStop(1, 'rgba(255,255,255,0)')
          c.fillStyle = g
          c.fillRect(0, 0, 64, 64)
        })
      })
    )
    this.kok.add(this.lamba)
  }
  gokdelen() {
    const ust = (this.ustKat = grupKoy(this.kok)),
      alt = (this.altKat = grupKoy(this.kok))
    // Dairenin üstü, kuş bakışına geçerken gürültülü bir silinmeyle kaybolur
    const sil = kaynak => {
      const m = kaynak.clone(),
        eski = kaynak.onBeforeCompile,
        kimlik = 'sil' + kaynak.uuid
      m.userData = { ...kaynak.userData }
      m.customProgramCacheKey = () => kimlik
      m.onBeforeCompile = (s, r) => {
        eski?.(s, r)
        s.uniforms.uSil = U.uSil
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 wS;')
          .replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nwS=(modelMatrix*wq).xyz;'
          )
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 wS;uniform float uSil;float hS(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}'
          )
          .replace(
            '#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\n if(uSil>0.&&wS.y>2.9){float k=(1.-clamp((wS.y-2.9)/40.,0.,1.))*.62+hS(vec3(floor(wS.x/4.),floor(wS.y/3.4),floor(wS.z/4.)))*.12; float sf=1.-smoothstep(k,k+.26,uSil*1.02); float dt=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(sf<=dt) discard;}'
          )
      }
      return m
    }
    const prn = sil(new THREE.MeshStandardMaterial({ color: '#9a7245', metalness: 0.75, roughness: 0.42 }))
    const cam = sil(
      Object.assign(new THREE.MeshStandardMaterial({ color: '#0b1218', metalness: 0, roughness: 0.12 }), {
        onBeforeCompile: s => {
          Object.assign(s.uniforms, gokDegisken())
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GOK).replace(
            '#include <opaque_fragment>',
            `
        // Camın arkasında sahte oda (interior mapping): pencere başına derinlikli bir hacim
        { vec3 gn=normalize(cross(dFdx(wS),dFdy(wS))); bool yx=abs(gn.x)>.5; vec3 V=normalize(wS-cameraPosition); float u=yx?wS.z:wS.x; vec3 q=vec3(u/4.,(wS.y+98.6)/3.4,0.); vec2 id=floor(q.xy); vec2 f=fract(q.xy); vec3 d=yx?vec3(V.z/4.,V.y/3.4,abs(V.x)/4.5):vec3(V.x/4.,V.y/3.4,abs(V.z)/4.5);
        vec3 t3=vec3(((d.x>0.?1.:0.)-f.x)/d.x,((d.y>0.?1.:0.)-f.y)/d.y,1./max(d.z,.001)); float t=min(t3.x,min(t3.y,t3.z)); vec3 h=vec3(f,0.)+d*t; float a=hS(vec3(id,yx?sign(gn.x):sign(gn.z)*3.));
        vec3 duv=t==t3.y?(d.y>0.?vec3(1.,.95,.86):vec3(.42,.28,.18)):(t==t3.z?vec3(.78,.68,.55):vec3(.62,.54,.46)); float esya=step(h.y,.28+.12*hS(vec3(id,floor(h.x*5.))))*step(.6,h.z); duv=mix(duv,vec3(.22,.17,.15),esya*.8); float per=step(a,.3)*step(f.x,.3+a); duv=mix(duv,vec3(.9,.85,.76),per*.8);
        float yan=step(.42,a); vec3 sc=mix(vec3(1.,.66,.36),vec3(1.,.84,.62),hS(vec3(id,5.))); vec3 ici=duv*(mix(.17,.0,uGece)+sc*yan*max(uGece,uAksam*.35)*1.3*(1.-h.z*.45));
        // Her pencere çok az farklı durur, yansıma bu yüzden kırık kırık görünür
        vec2 egim=(vec2(hS(vec3(id,11.)),hS(vec3(id,12.)))-.5)*.034+(vec2(hS(vec3(floor(q.x*2.),id.y,13.)),0.)-.5)*.012; vec3 N=normalize(gn*sign(dot(gn,-V))+(yx?vec3(0.,egim.y,egim.x):vec3(egim.x,egim.y,0.))); vec3 R=reflect(V,N); float c=max(dot(N,-V),0.), fr=.20+.80*pow(1.-c,4.);
        vec3 yn=pow(max(gokD(R),0.),vec3(2.2)); yn=mix(yn,mix(vec3(.05,.13,.17),vec3(.012,.018,.035),uGece),smoothstep(.0,-.22,R.y)); float gd=pow(max(dot(R,uGunes),0.),900.)*(1.-uGece)*(1.-uBulut); outgoingLight=outgoingLight*.5+ici*(1.-fr)*vec3(.82,.93,.95)+yn*fr*mix(1.,1.35,uGece)+vec3(9.,6.8,4.2)*gd; }
        #include <opaque_fragment>`
          )
        }
      })
    )
    const W = 24,
      D = 16,
      o = new THREE.Object3D(),
      DW = W + 2.7,
      DD = D + 2.7
    const uvm = (g, ts) => {
      const a = g.attributes.position,
        uv = g.attributes.uv
      for (let i = 0; i < a.count; i++) uv.setXY(i, (a.getX(i) + a.getZ(i)) / ts, a.getY(i) / ts)
      return g
    }
    // Köşeleri yuvarlak kat plakası
    const yuv = (w, d, r) => {
      const s = new THREE.Shape(),
        a = w / 2,
        b = d / 2
      s.moveTo(-a + r, -b)
      s.lineTo(a - r, -b)
      s.absarc(a - r, -b + r, r, -Math.PI / 2, 0)
      s.lineTo(a, b - r)
      s.absarc(a - r, b - r, r, 0, Math.PI / 2)
      s.lineTo(-a + r, b)
      s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI)
      s.lineTo(-a, -b + r)
      s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5)
      return s
    }
    const plaka = (w, d, h, r, ts = 3) =>
      uvm(
        new THREE.ExtrudeGeometry(yuv(w, d, r), {
          depth: h,
          bevelEnabled: false,
          curveSegments: mobil ? 5 : 9
        }).rotateX(-Math.PI / 2),
        ts
      )
    const halka = (w, d, r, h) => {
      const n = yuv(w, d, r).getSpacedPoints(mobil ? 44 : 76),
        v = [],
        uv = [],
        ix = []
      n.forEach((q, i) => {
        v.push(q.x, 0, q.y, q.x, h, q.y)
        uv.push(i, 0, i, 1)
        if (i) {
          const k = i * 2
          ix.push(k - 2, k, k - 1, k, k + 1, k - 1)
        }
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(ix)
      g.computeVertexNormals()
      return g
    }
    // Balkonlar katlar boyunca yumuşak bir dalga çizer, 27. katta düz kalır
    const dalga = k => {
      const s = Math.min(1, Math.abs(k - 0.5) / 5)
      return [1 + 0.052 * Math.sin(k * 0.36) * s, 1 + 0.075 * Math.sin(k * 0.36 + 1.9) * s]
    }
    const kat = []
    for (let k = -26; k <= 13; k++) {
      const [a, b] = dalga(k)
      kat.push([k * KAT, a, b, k])
    }
    kat.push([14 * KAT, 1, 1, 14])
    const dok = (l, g, m, golge = true) => {
      for (const [grp, fn] of [
        [ust, y => y > 2],
        [alt, y => y <= 2]
      ]) {
        const s = l.filter(e => fn(e[0]))
        if (!s.length) continue
        const im = new THREE.InstancedMesh(g, m, s.length)
        s.forEach(([y, a, b], i) => {
          o.position.set(0, y, 0)
          o.rotation.set(0, 0, 0)
          o.scale.set(a, 1, b)
          o.updateMatrix()
          im.setMatrixAt(i, o.matrix)
        })
        im.castShadow = golge
        im.receiveShadow = true
        grp.add(im)
      }
    }
    const tas = sil(
        Object.assign(MALZEME.traverten.clone(), { color: new THREE.Color(1.2, 1.19, 1.17), roughness: 0.6 })
      ),
      korkuluk = sil(
        new THREE.MeshStandardMaterial({
          color: '#cfe0e6',
          roughness: 0.06,
          metalness: 0.2,
          transparent: true,
          opacity: 0.26,
          side: 2,
          depthWrite: false,
          envMapIntensity: 1.5
        })
      )
    this.serit = sil(
      new THREE.MeshStandardMaterial({
        color: '#a67c48',
        metalness: 0.8,
        roughness: 0.35,
        emissive: '#ffb866',
        emissiveIntensity: 0
      })
    )
    dok(
      kat.map(e => [e[0] - (e[3] ? 0.34 : 0.4), e[1], e[2]]),
      plaka(DW, DD, 0.34, 2.1),
      tas
    )
    dok(
      kat.map(e => [e[0] - 0.41, e[1] * 0.996, e[2] * 0.994]),
      halka(DW, DD, 2.1, 0.075),
      this.serit,
      false
    )
    const kk = kat.filter(e => e[3] && e[3] < 14)
    dok(kk, halka(DW - 0.16, DD - 0.16, 2.02, 1.02), korkuluk, false)
    dok(
      kk,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          yuv(DW - 0.16, DD - 0.16, 2.02)
            .getSpacedPoints(mobil ? 40 : 72)
            .slice(0, -1)
            .map(q => new THREE.Vector3(q.x, 1.04, q.y)),
          true
        ),
        mobil ? 44 : 84,
        0.035,
        4,
        true
      ),
      prn,
      false
    )
    const kutu = (g, y0, y1, w = W - 0.9, d = D - 0.9) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), cam)
      m.position.y = (y0 + y1) / 2
      m.castShadow = true
      g.add(m)
      return m
    }
    kutu(ust, KAT, 14 * KAT)
    kutu(alt, -26 * KAT, -0.5)
    // Cephe boyunca yükselen traverten ve bronz kanatlar
    const kn = []
    for (let i = 0; i <= 6; i++)
      for (const s of [-1, 1])
        kn.push([-12 + i * 4 + (i === 0 ? 0.5 : i === 6 ? -0.5 : 0), s * (D / 2 - 0.2), 0.34, 0.62, i % 3 === 0])
    for (let i = 1; i < 4; i++) for (const s of [-1, 1]) kn.push([s * (W / 2 - 0.2), -8 + i * 4, 0.62, 0.34, 0])
    for (let i = 0; i < 24; i++)
      for (const s of [-1, 1]) if (i % 4 === 1) kn.push([-12 + (i + 1), s * (D / 2 - 0.42), 0.06, 0.12, 1])
    for (const [g, a, b] of [
      [ust, KAT, 14 * KAT],
      [alt, -26 * KAT, -0.4]
    ])
      for (const br of [0, 1]) {
        const gs = kn
            .filter(q => !!q[4] === !!br)
            .map(([x, z, w, d]) => new THREE.BoxGeometry(w, b - a, d).translate(x, (a + b) / 2, z)),
          m = new THREE.Mesh(uvm(mergeGeometries(gs), 3), br ? prn : tas)
        m.castShadow = true
        m.receiveShadow = true
        g.add(m)
      }
    // İnce kemerli revak: girişte ve taçta aynı motif
    const revak = (g, w, d, h, mod, y, kal = 0.6) => {
      const gs = [],
        yan = (u, yer, don) => {
          const n = Math.round(u / mod),
            m = u / n,
            p = new THREE.Shape()
          p.moveTo(-m / 2, 0)
          p.lineTo(m / 2, 0)
          p.lineTo(m / 2, h)
          p.lineTo(-m / 2, h)
          p.closePath()
          p.holes.push(kemerSekli(m * 0.74, h * 0.93))
          for (let i = 0; i < n; i++)
            gs.push(
              new THREE.ExtrudeGeometry(p, { depth: kal, bevelEnabled: false, curveSegments: mobil ? 8 : 14 })
                .translate(-u / 2 + m * (i + 0.5), 0, yer - kal / 2)
                .rotateY(don)
            )
        }
      yan(w, d / 2, 0)
      yan(w, d / 2, Math.PI)
      yan(d, w / 2, Math.PI / 2)
      yan(d, w / 2, -Math.PI / 2)
      const m = new THREE.Mesh(uvm(mergeGeometries(gs), 3), tas)
      m.position.y = y
      m.castShadow = m.receiveShadow = true
      g.add(m)
    }
    const tek = (g, geo, m, y, x = 0, z = 0) => {
      const q = new THREE.Mesh(geo, m)
      q.position.set(x, y, z)
      q.castShadow = q.receiveShadow = true
      g.add(q)
      return q
    }
    const ty = -26 * KAT - 0.34,
      th = ty - ZEMIN - 0.9
    revak(alt, 27, 19, th, 3.4, ZEMIN + 0.9)
    for (let i = 0; i < 3; i++) tek(alt, plaka(34 - i * 1.6, 26 - i * 1.6, 0.3, 4), MALZEME.mermerMat, ZEMIN + i * 0.3)
    const lob = new THREE.Mesh(new THREE.BoxGeometry(23, th, 15), cam)
    lob.position.set(0, ZEMIN + 0.9 + th / 2, 0)
    alt.add(lob)
    tek(alt, plaka(30, 22, 0.4, 3.2), tas, ty - 0.05)
    // Yan kanatlar: teras, havuz ve şezlonglar
    for (const s of [-1, 1]) {
      const x = s * 33
      tek(alt, new THREE.BoxGeometry(26, 4.6, 17), cam, ZEMIN + 2.6, x, -4)
      tek(alt, plaka(30, 21, 0.45, 4), tas, ZEMIN + 4.9, x, -4)
      tek(alt, halka(29.6, 20.6, 3.9, 1), korkuluk, ZEMIN + 5.35, x, -4).castShadow = false
      const ay = []
      for (let i = 0; i < 8; i++)
        for (const z of [-1, 1])
          ay.push(new THREE.BoxGeometry(0.4, 4.9, 0.4).translate(-13.6 + i * 3.89, 2.45, z * 9.3))
      tek(alt, uvm(mergeGeometries(ay), 3), tas, ZEMIN, x, -4)
      tek(
        alt,
        plaka(17, 6, 0.08, 2.6),
        new THREE.MeshStandardMaterial({
          color: '#2fb3c6',
          roughness: 0.05,
          metalness: 0.1,
          emissive: '#1b8fa6',
          emissiveIntensity: 0.25
        }),
        ZEMIN + 5.36,
        x,
        -7
      )
      const sz = []
      for (let i = 0; i < 7; i++) sz.push(new THREE.BoxGeometry(0.75, 0.3, 2).translate(-9 + i * 2.6, 0.2, 2.4))
      tek(alt, mergeGeometries(sz), MALZEME.beyazMat, ZEMIN + 5.35, x, -4)
    }
    // Taç: geri çekilmiş iki kat, kemerli revak ve ince çatı
    const cy = 14 * KAT
    revak(ust, 21.6, 13.6, 7.4, 2.7, cy, 0.45)
    tek(ust, plaka(24, 16, 0.42, 2), tas, cy + 7.4)
    tek(ust, halka(24.04, 16.04, 2, 0.1), this.serit, cy + 7.36).castShadow = false
    kutu(ust, cy + 7.8, cy + 11, 15, 8.4)
    tek(ust, plaka(18, 11.4, 0.36, 1.8), tas, cy + 11)
    const tkn = []
    for (let i = 0; i <= 9; i++)
      for (const z of [-1, 1]) tkn.push(new THREE.BoxGeometry(0.14, 3.2, 0.3).translate(-7.6 + i * 1.69, 1.6, z * 4.5))
    tek(ust, mergeGeometries(tkn), prn, cy + 7.8)
    this.tacIsik = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 7.2, 10.8),
      sil(
        new THREE.MeshStandardMaterial({
          color: '#4a3b2a',
          metalness: 0.3,
          emissive: '#ffbd74',
          emissiveIntensity: 0,
          roughness: 0.35
        })
      )
    )
    this.tacIsik.position.y = cy + 3.6
    ust.add(this.tacIsik)
    this.ikaz = [-1, 1].map(s => {
      const m = isikliMalzeme('#ff3b28', 0)
      tek(ust, new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6), prn, cy + 12.9, s * 7, 0)
      return tek(ust, new THREE.SphereGeometry(0.24, 10, 8), m, cy + 14.6, s * 7, 0).material
    })
    // Kat bahçeleri
    const r = rasgele(5),
      bt = []
    for (let k = -26; k <= 13; k++)
      if (k)
        for (let i = 0; i < 26; i++) {
          if (r() < 0.74) continue
          const yz = r() < 0.5 ? 1 : -1
          bt.push(r() < 0.68 ? [-12 + r() * 24, k * KAT + 0.3, yz * 8.75] : [yz * 12.75, k * KAT + 0.3, -8 + r() * 16])
        }
    {
      const c = rasgele(31),
        yp = [],
        don = new THREE.Object3D()
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          v = 1 - ((i + 0.5) / 11) * 1.5,
          q = Math.sqrt(Math.max(0, 1 - v * v)) * 0.3,
          b = 0.46 + (i % 3) * 0.08,
          g = new THREE.PlaneGeometry(b, b),
          u = g.attributes.uv
        for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * 0.5)
        g.rotateX((c() - 0.5) * 1.5)
          .rotateY(a * 1.7)
          .translate(Math.cos(a) * q, 0.34 + v * 0.2, Math.sin(a) * q)
        yp.push(
          this.sade(
            g,
            (x, y) => {
              const k = 0.55 + y * 1.1
              return [k, k * 1.02, k * 0.92]
            },
            (x, y, z) => [x, y - 0.1, z]
          )
        )
      }
      const cali = mergeGeometries(yp),
        saksi = new THREE.BoxGeometry(1.5, 0.34, 0.36),
        ym = sil(this.yaprakM()),
        sm = sil(new THREE.MeshStandardMaterial({ color: '#6d5a45', roughness: 0.7 })),
        rk = new THREE.Color()
      for (const [g, fn] of [
        [ust, y => y > 2],
        [alt, y => y < 2]
      ]) {
        const l = bt.filter(b => fn(b[1])),
          im = new THREE.InstancedMesh(cali, ym, l.length * 4),
          sk = new THREE.InstancedMesh(saksi, sm, l.length)
        l.forEach(([x, y, z], i) => {
          const yan = Math.abs(x) > 12.5
          don.position.set(x, y - 0.13, z)
          don.rotation.set(0, yan ? Math.PI / 2 : 0, 0)
          don.scale.set(1, 1, 1)
          don.updateMatrix()
          sk.setMatrixAt(i, don.matrix)
          for (let j = 0; j < 4; j++) {
            const e = (j - 1.5) * 0.4 + (r() - 0.5) * 0.16,
              sar = j === 1 && i % 3 === 0
            don.position.set(
              x + (yan ? (sar ? Math.sign(x) * 0.32 : 0) : e),
              y - (sar ? 0.42 : 0.02),
              z + (yan ? e : sar ? Math.sign(z) * 0.32 : 0)
            )
            don.rotation.set(0, r() * 6, 0)
            don.scale.set(1, sar ? 1.5 : 0.8 + r() * 0.8, 1).multiplyScalar(0.75 + r() * 0.6)
            don.updateMatrix()
            im.setMatrixAt(i * 4 + j, don.matrix)
            im.setColorAt(i * 4 + j, rk.setHSL(0.1 + r() * 0.16, 0.32, 0.52 + r() * 0.34))
          }
        })
        im.castShadow = false
        sk.castShadow = true
        g.add(im, sk)
      }
    }
    // Uzaktan bakınca dairemizin katı hafifçe parlar
    const kt = tuval(1536, 256, (c, w, h) => {
      c.fillStyle = '#b39f80'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 6; i++) {
        const x = (i + 0.5) * 256,
          q = c.createLinearGradient(0, 30, 0, h)
        q.addColorStop(0, '#fff0cf')
        q.addColorStop(0.55, '#ffd596')
        q.addColorStop(1, '#b98350')
        c.fillStyle = q
        c.beginPath()
        c.arc(x, 122, 98, Math.PI, 0)
        c.lineTo(x + 98, h)
        c.lineTo(x - 98, h)
        c.fill()
        c.fillStyle = '#6b4a2c'
        for (const d of [-33, 33]) c.fillRect(x + d - 2, 28, 4, h)
        c.fillRect(x - 98, 120, 196, 4)
      }
    })
    const kg = new THREE.BoxGeometry(W + 0.1, 2.95, D + 0.1),
      ku = kg.attributes.uv
    for (let i = 0; i < 8; i++) ku.setX(i, (ku.getX(i) * 4) / 6)
    this.katIsik = new THREE.Mesh(kg, new THREE.MeshBasicMaterial({ map: kt, toneMapped: false }))
    this.katIsik.position.y = 1.5
    this.kok.add(this.katIsik)
  }
  kuslar() {
    const g = new THREE.BufferGeometry() // gövde + iki kanat
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          0, 0, 0.5, -0.09, 0, 0, 0.09, 0, 0, 0, 0, -0.45, 0.09, 0, 0, -0.09, 0, 0, 0.05, 0, 0.16, 0.62, 0, 0.04, 0.05,
          0, -0.14, 0.62, 0, 0.04, 1.25, 0, -0.16, 0.05, 0, -0.14, -0.05, 0, 0.16, -0.05, 0, -0.14, -0.62, 0, 0.04,
          -0.62, 0, 0.04, -0.05, 0, -0.14, -1.25, 0, -0.16
        ],
        3
      )
    )
    g.computeVertexNormals()
    const n = 34,
      f = new Float32Array(n * 4),
      r = rasgele(11)
    for (let i = 0; i < n; i++) f.set([r() * 6.28, 0.6 + r() * 0.8, r(), r()], i * 4)
    const ig = new THREE.InstancedBufferGeometry()
    ig.index = null
    ig.attributes = { ...g.attributes }
    ig.setAttribute('faz', new THREE.InstancedBufferAttribute(f, 4))
    ig.instanceCount = n
    this.kus = new THREE.Mesh(
      ig,
      new THREE.ShaderMaterial({
        side: 2,
        uniforms: { uT: U.uT, uGece: U.uGece },
        vertexShader: /* glsl */ `uniform float uT;attribute vec4 faz;varying float k;void main(){
      float grup=step(.5,faz.z); float a=uT*(.05+.03*faz.y)*(grup>.5?1.:-.8)+faz.x; float R=mix(70.,190.,faz.w)+grup*60.; vec3 c=vec3(cos(a)*R,-62.+faz.z*70.+sin(uT*.25+faz.x)*6.,sin(a)*R*.75-55.); float yon=grup>.5?1.:-1.; vec3 il=normalize(vec3(-sin(a)*yon,.0,cos(a)*.75*yon)); vec3 sg=normalize(cross(vec3(0.,1.,0.),il));
      float s=sin(uT*(5.5+faz.y*3.)+faz.x*9.)*smoothstep(-.2,.6,sin(uT*.5+faz.x*4.)); vec3 p=position*1.9; float ka=abs(p.x); p.y+=ka*s*.42+ka*.12; k=ka; vec3 w=c+sg*p.x+vec3(0.,1.,0.)*(p.y+p.x*.22)+il*p.z; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader:
          'varying float k;uniform float uGece;void main(){vec3 c=mix(vec3(.96),vec3(.42,.44,.48),smoothstep(1.3,2.2,k));gl_FragColor=vec4(pow(c*mix(1.,.16,uGece),vec3(2.2)),0.);}'
      })
    )
    this.kus.frustumCulled = false
    this.kok.add(this.kus)
  }
  tekneler() {
    const s = new THREE.Shape()
    s.moveTo(-0.5, 0)
    s.quadraticCurveTo(-0.45, -0.16, -0.2, -0.18)
    s.lineTo(0.3, -0.18)
    s.quadraticCurveTo(0.5, -0.1, 0.62, 0.02)
    s.closePath()
    const gv = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.05,
      bevelSegments: 2
    }).translate(0, 0, -0.11)
    const y1 = new THREE.Shape()
    y1.moveTo(0.06, 0.1)
    y1.lineTo(0.06, 1.25)
    y1.quadraticCurveTo(0.4, 0.6, 0.56, 0.12)
    y1.closePath()
    const y2 = new THREE.Shape()
    y2.moveTo(0, 0.16)
    y2.lineTo(0, 1.4)
    y2.quadraticCurveTo(-0.34, 0.7, -0.44, 0.16)
    y2.closePath()
    const ye = new THREE.MeshStandardMaterial({
        color: '#fbf7ee',
        roughness: 0.8,
        side: 2,
        emissive: '#ffb66a',
        emissiveIntensity: 0
      }),
      bz = new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.4 })
    this.yelken = ye
    this.tekne = [
      [-150, -260, 13, 1],
      [120, -340, 16, -1],
      [-330, -620, 22, 1],
      [260, -760, 20, -1],
      [40, -1100, 26, 1],
      [420, -420, 13, -1]
    ].map(([x, z, b, y]) => {
      const g = grupKoy(this.kok, [x, DENIZ + 2.6, z])
      g.scale.set(b * y, b, b)
      g.add(
        new THREE.Mesh(gv, bz),
        new THREE.Mesh(new THREE.ShapeGeometry(y1), ye),
        new THREE.Mesh(new THREE.ShapeGeometry(y2), ye)
      )
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.45, 6).translate(0.02, 0.72, 0), bz)
      g.add(d)
      g.userData = { x, y }
      return g
    })
  }
  // İskele ve bağlı yatlar
  marina() {
    const u = grupKoy(this.kok),
      gs = []
    for (const x of [96, -118]) {
      gs.push(new THREE.BoxGeometry(4, 0.5, 74).translate(x, DENIZ + 3.6, -140))
      for (let i = 0; i < 9; i++)
        gs.push(new THREE.CylinderGeometry(0.35, 0.35, 5, 8).toNonIndexed().translate(x, DENIZ + 1.6, -106 - i * 8.6))
    }
    const isk = new THREE.Mesh(
      mergeGeometries(gs.map(g => (g.index ? g.toNonIndexed() : g))),
      new THREE.MeshStandardMaterial({ color: '#b99a73', roughness: 0.85 })
    )
    isk.receiveShadow = true
    u.add(isk)
    const sek = (n, d, y) => {
      const s = new THREE.Shape()
      n.forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b))
      return new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.25,
        bevelSegments: 2
      }).translate(0, y, -d / 2)
    }
    const gv = mergeGeometries([
        sek(
          [
            [-9, 0],
            [7.5, 0],
            [11, 2.5],
            [-9, 2]
          ],
          4,
          0
        ),
        sek(
          [
            [-6.5, 0],
            [4.5, 0],
            [2.8, 1.9],
            [-6, 1.9]
          ],
          2.9,
          2.3
        ),
        sek(
          [
            [-4.5, 0],
            [1.8, 0],
            [0.6, 1.3],
            [-4, 1.3]
          ],
          2.2,
          4.4
        )
      ]),
      cm = mergeGeometries([
        new THREE.BoxGeometry(8.4, 0.8, 3.5).translate(-1.3, 3.5, 0),
        new THREE.BoxGeometry(4.6, 0.55, 2.8).translate(-1.5, 5.2, 0)
      ]),
      o = new THREE.Object3D(),
      l = []
    for (const x of [96, -118])
      for (let i = 0; i < 6; i++)
        l.push(
          [x + 14, -110 - i * 11.5, 0, 0.8 + (i % 3) * 0.16],
          [x - 14, -110 - i * 11.5, Math.PI, 0.86 + ((i + 1) % 3) * 0.14]
        )
    l.push([-210, -330, 0.5, 2.1], [190, -230, 2.8, 1.5])
    for (const [g, m] of [
      [gv, new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.25 })],
      [cm, new THREE.MeshStandardMaterial({ color: '#10161f', roughness: 0.08, metalness: 0.5 })]
    ]) {
      const q = new THREE.InstancedMesh(g, m, l.length)
      l.forEach(([x, z, a, s], i) => {
        o.position.set(x, DENIZ + 2.1, z)
        o.rotation.set(0, a, 0)
        o.scale.setScalar(s)
        o.updateMatrix()
        q.setMatrixAt(i, o.matrix)
      })
      q.frustumCulled = false
      u.add(q)
    }
    this.uzak.push(u)
  }
  yagmur() {
    const n = mobil ? 900 : 2200,
      p = new Float32Array(n * 6),
      r = rasgele(3)
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * 60,
        y = r() * 40,
        z = (r() - 0.5) * 60
      p.set([x, y, z, x + 0.05, y - 0.9, z], i * 6)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    this.ygm = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uT: U.uT, uG: { value: 0 }, uK: { value: new THREE.Vector3() } },
        vertexShader:
          'uniform float uT;uniform vec3 uK;varying float ic;void main(){vec3 p=position;p.y=mod(p.y-uT*26.,40.)-20.;vec3 w=p+uK;ic=(abs(w.x)<12.2&&w.z<8.2&&w.z>-5.5&&w.y>-.3&&w.y<3.3||(w.x>0.&&abs(w.x)<12.2&&abs(w.z)<8.2&&w.y>-.3&&w.y<3.3))?0.:1.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
        fragmentShader:
          'uniform float uG;varying float ic;void main(){if(ic<.99)discard;gl_FragColor=vec4(.78,.85,.93,.32*uG);}'
      })
    )
    this.ygm.frustumCulled = false
    this.ygm.visible = false
    this.kok.add(this.ygm)
  }
  // gece: hedef 0/1; geçiş gün batımından geçer
  ayarla({ gece, hava }, aninda) {
    if (gece !== undefined) this.hedef.gece = gece ? 1 : 0
    if (hava) {
      this.hedef.bulut = hava === 'gunesli' ? 0 : hava === 'bulutlu' ? 0.82 : 1
      this.hedef.yagmur = hava === 'yagmurlu' ? 1 : 0
    }
    if (aninda) {
      this.evre = this.hedef.gece
      U.uBulut.value = this.hedef.bulut
      this.yag = this.hedef.yagmur
      this.isikla()
      this.yonle()
    }
  }
  isikla() {
    if (!this.kuruldu) return
    const e = this.evre,
      a = ss(0, 0.45, e) * (1 - ss(0.6, 1, e)),
      g = ss(0.5, 1, e),
      b = U.uBulut.value
    U.uAksam.value = ss(0, 0.45, e)
    U.uGece.value = g
    const c = this.gunes.color.set('#fff0da').lerp(new THREE.Color('#ff9a55'), a)
    if (g > 0.5) c.set('#9db7e8')
    this.gunes.intensity =
      (g > 0.5 ? ss(0.5, 1, g) * 0.55 : 4.2 * (1 - a * 0.55) * (1 - ss(0, 0.5, g))) * (1 - b * 0.78)
    const gc = g > 0.5,
      io = this.icOrtam
    if (io) {
      this.sahne.environment = io.doku
      this.sahne.environmentRotation.y = 0
    } else {
      this.sahne.environmentRotation.y = 0.261 * Math.PI * 2
    }
    if (!io && this.ortamGun && this.sahne.environment !== (gc ? this.ortamGece : this.ortamGun))
      this.sahne.environment = gc ? this.ortamGece : this.ortamGun
    this.sahne.environmentIntensity = io
      ? io.guc
      : gc
        ? 0.4 + 0.6 * ss(0.5, 1, g)
        : (0.62 - a * 0.2 + b * 0.1) * (1 - g * 1.2)
    // Dış yüzeyler her zaman gökyüzünü görür: odanın ışığı pencereden görünen binalara bulaşmaz
    if (this.disM && this.ortamGun) {
      const o = gc ? this.ortamGece : this.ortamGun,
        k = gc ? 0.4 + 0.6 * ss(0.5, 1, g) : (0.62 - a * 0.2 + b * 0.1) * (1 - g * 1.2)
      for (const m of this.disM) {
        m.envMap = o
        m.envMapIntensity = k * (m.userData.ek ?? 1)
        m.envMapRotation.y = 0.261 * Math.PI * 2
      }
    }
    ORTAK.uGolgeB.value = gc ? 0 : 0.5 * (1 - b) * (1 - a * 0.6)
    {
      const w = ORTAK.uHava.value,
        k =
          g > 0.5
            ? [0.016, 0.024, 0.055]
            : a > 0.01
              ? [0.42 + a * 0.3, 0.54 - a * 0.16, 0.7 - a * 0.3]
              : [0.42, 0.54, 0.7]
      w.x = k[0]
      w.y = k[1]
      w.z = k[2]
      w.w = 0.00072 + b * 0.0009
    }
    this.hemi.intensity = gc ? 0.34 : 0.4 * (1 - a * 0.3) + b * 0.25
    this.hemi.color.set(gc ? '#41588c' : '#bcd3ec')
    this.lamba.material.opacity = g * 0.95
    this.tacIsik.material.emissiveIntensity = 0.12 + a * 0.4 + g * 1.1
    this.yelken.emissiveIntensity = g * 0.035
    this.katIsik.material.color.setScalar(0.82 + g * 0.18)
    this.serit.emissiveIntensity = g * 1.5 + a * 0.5
  }
  guncelle(dt, kam) {
    U.uT.value += dt
    ORTAK.uHavaT.value = U.uT.value
    const e = this.evre
    if (e !== this.hedef.gece) {
      const y = Math.sign(this.hedef.gece - e)
      this.evre = Math.min(1, Math.max(0, e + (y * dt) / 4.5))
      this.isikla()
      this.yonle()
      this.degisti = true
    }
    const b = U.uBulut.value,
      h = this.hedef.bulut
    if (Math.abs(b - h) > 0.002) {
      U.uBulut.value = b + (h - b) * (1 - Math.exp(-1.4 * dt))
      this.isikla()
    }
    this.yag = (this.yag || 0) + (this.hedef.yagmur - (this.yag || 0)) * (1 - Math.exp(-1.4 * dt))
    this.ygm.visible = this.yag > 0.02
    if (this.ygm.visible) {
      this.ygm.material.uniforms.uG.value = this.yag
      this.ygm.material.uniforms.uK.value.copy(kam.position)
    }
    this.kubbe.position.copy(kam.position)
    {
      const n = U.uGece.value * (0.25 + 5 * Math.max(0, Math.sin(U.uT.value * 2.1)) ** 6)
      this.ikaz.forEach(m => {
        m.emissiveIntensity = n
      })
    }
    const t = U.uT.value
    for (const g of this.tekne) {
      g.position.x = g.userData.x + ((t * 1.1 * g.userData.y + 900) % 1) + Math.sin(t * 0.02 * g.userData.y) * 60
      g.rotation.z = Math.sin(t * 0.8 + g.userData.x) * 0.035
      g.position.y = DENIZ + 2.6 + Math.sin(t * 0.9 + g.userData.x) * 0.35
    }
  }
}
