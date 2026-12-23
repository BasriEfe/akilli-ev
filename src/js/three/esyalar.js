// Cihaz ve eşya yapıcıları. Her biri { g, tik(durum, t, dt) } döndürür.
// Aynı yapıcı hem evin içinde hem de kontrol ekranında kullanılır.
import {
  THREE,
  MALZEME,
  grupKoy,
  hareketliGrup,
  kutuKoy,
  silindirKoy,
  kirlent,
  serili,
  kureKoy,
  halkaKoy,
  tornaKoy,
  kalipKoy,
  duzlemKoy,
  boruKoy,
  parcaKoy,
  isikliMalzeme,
  ozelMalzeme,
  tuval,
  ekranMat,
  model,
  yaklas,
  kemerSekli,
  rasgele
} from './lib3.js'
import { KIYAFET, KITAPLAR } from '../core/devices.js'
import { genel } from '../core/store.js'
import { T } from '../core/i18n.js'
import { kameraCiz } from '../core/kamera.js'
const P = Math.PI,
  sn = s => (s ? (Date.now() - s) / 1000 : 1e9)
const yumusak = x => {
  x = Math.min(1, Math.max(0, x))
  return x * x * (3 - 2 * x)
}
const led = (u, yer, r = 0.008, renk = '#7fe0a8') => {
  const m = isikliMalzeme(renk, 2)
  kureKoy(u, r, m, yer, { seg: 8, seg2: 6, golge: false, dyn: true })
  return m
}
const yazi = (c, t, x, y, b, r = '#f3ead9', f = 'Figtree Variable, sans-serif', h = 'center') => {
  c.fillStyle = r
  c.font = `${b}px ${f}`
  c.textAlign = h
  c.textBaseline = 'middle'
  c.fillText(t, x, y)
}
const SERIF = 'Marcellus, serif'
// Buhar / duman / su parçacıkları: tek çizimlik Points
const damlaDoku = () =>
  (damlaDoku.t ??= tuval(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,.9)')
    g.addColorStop(0.4, 'rgba(255,255,255,.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  }))
function parcacik(
  u,
  n,
  yer,
  {
    renk = '#ffffff',
    boy = 0.06,
    hiz = [0, 0.25, 0],
    yay = [0.03, 0, 0.03],
    omur = 2,
    op = 0.35,
    ek = false,
    sal = 0.03
  }
) {
  const g = new THREE.BufferGeometry(),
    f = new Float32Array(n * 3),
    p = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    f.set([Math.random(), Math.random() - 0.5, Math.random() - 0.5], i * 3)
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('faz', new THREE.BufferAttribute(f, 3))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3)
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: ek ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      t: { value: 0 },
      g: { value: 0 },
      h: { value: new THREE.Vector3(...hiz) },
      y: { value: new THREE.Vector3(...yay) },
      r: { value: new THREE.Color(renk) },
      d: { value: damlaDoku() },
      b: { value: boy },
      o: { value: omur }
    },
    vertexShader: `uniform float t,b,o;uniform vec3 h,y;attribute vec3 faz;varying float a;void main(){float k=fract(faz.x+t/o);vec3 p=h*k*o+vec3(faz.y*2.*y.x,faz.x*y.y,faz.z*2.*y.z)+vec3(sin(t*2.+faz.y*20.),0.,cos(t*1.7+faz.z*20.))*k*${sal.toFixed(3)};a=sin(k*3.1416);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=b*(.5+k)*projectionMatrix[1][1]*700./-v.z;}`,
    fragmentShader: `uniform sampler2D d;uniform vec3 r;uniform float g;varying float a;void main(){gl_FragColor=vec4(r,texture2D(d,gl_PointCoord).a*a*g*${op.toFixed(3)});}`
  })
  const pt = new THREE.Points(g, m)
  pt.position.set(...yer)
  pt.userData.dyn = true
  pt.visible = false
  u.add(pt)
  return (acik, dt, siddet = 1) => {
    const x = m.uniforms.g
    x.value = yaklas(x.value, acik ? siddet : 0, dt, 3)
    pt.visible = x.value > 0.01
    m.uniforms.t.value += dt
  }
}
// Kıvrımlı kumaş (perde)
function kumas(u, w, h, mat, yer) {
  const m = duzlemKoy(u, w, h, mat, yer, { sx: 60, sy: 1, dyn: true }),
    p = m.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * P * 22) * 0.055)
  m.geometry.computeVertexNormals()
  m.castShadow = true
  return m
}

// Kıvrık yaprak: ortasından hafif katlı, ucu aşağı sarkar. Çiçek taç yaprağı da aynı biçimden çıkar
let yaprakG
// Saksıya yaprak ekler
const yaprakKoy = (g, yer, yon, egim, boy, en, mal = MALZEME.yaprakCift) => {
  yaprakG ??= (() => {
    const q = new THREE.PlaneGeometry(1, 1, 4, 7),
      p = q.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5,
        x = p.getX(i),
        w = Math.pow(Math.sin(P * Math.pow(t, 0.72)), 0.8) + (t < 0.05 ? 0.06 : 0)
      p.setXYZ(i, x * w, t * (1 - t * 0.12), Math.abs(x) * w * 0.35 - t * t * 0.3)
    }
    q.computeVertexNormals()
    return q
  })()
  const m = new THREE.Mesh(yaprakG, mal)
  m.position.set(...yer)
  m.rotation.set(egim, yon, 0, 'YXZ')
  m.scale.set(en, boy, boy)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export const YAPI = {
  // Oda lambaları: avize, sarkıt, halka ve bulut lamba. Parlaklığı ve rengi camına yansır
  // tek: cihaz ekranında gösterilirken sıradaki lambalardan yalnızca birkaçı çizilir
  isik(c, tek) {
    const g = new THREE.Group(),
      m = isikliMalzeme('#ffd9a8', 1),
      tip = c?.tip || 'halka'
    m.color.set(tip === 'bulut' ? '#f4efe6' : '#e6dccb') // kapalıyken opal cam gibi durur
    if (tip === 'avize') {
      for (const [r, y] of [
        [0.62, -0.75],
        [0.42, -0.55]
      ]) {
        halkaKoy(g, r, 0.022, MALZEME.pirinc, [0, y, 0], { don: [P / 2, 0, 0], seg: 64 })
        halkaKoy(g, r, 0.014, m, [0, y - 0.022, 0], { don: [P / 2, 0, 0], seg: 64, golge: false })
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * 2 * P + r
          boruKoy(
            g,
            [
              [Math.cos(a) * r, y, Math.sin(a) * r],
              [0, -0.02, 0]
            ],
            0.0035,
            MALZEME.pirinc,
            { seg: 2, s2: 4 }
          )
        }
      }
      silindirKoy(g, 0.07, 0.07, 0.03, MALZEME.pirinc, [0, -0.015, 0])
    } else if (tip === 'sarkit')
      for (const z of [-0.75, 0, 0.75]) {
        silindirKoy(g, 0.004, 0.004, 0.8, MALZEME.siyah, [0, -0.4, z], { seg: 6 })
        tornaKoy(
          g,
          [
            [0, 0.2],
            [0.03, 0.2],
            [0.05, 0.16],
            [0.13, 0.02],
            [0.135, 0],
            [0.12, 0.01],
            [0.04, 0.15]
          ],
          MALZEME.pirinc,
          [0, -1, z]
        )
        kureKoy(g, 0.055, m, [0, -0.95, z], { golge: false })
        silindirKoy(g, 0.05, 0.05, 0.02, MALZEME.pirinc, [0, -0.01, z])
      }
    else if (tip === 'bulut') {
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.2],
        [0.2, -0.03, 0.03, 0.15],
        [-0.2, -0.02, -0.02, 0.16],
        [0.08, 0.06, -0.1, 0.14],
        [-0.08, 0.04, 0.1, 0.15]
      ])
        kureKoy(g, r, m, [x, y - 0.45, z], { golge: false })
      silindirKoy(g, 0.004, 0.004, 0.4, MALZEME.beyaz, [0, -0.2, 0], { seg: 6 })
    } else if (tip === 'fener')
      for (const x of tek ? [0] : [-4.6, -1.5, 1.5, 4.6]) {
        kutuKoy(g, 0.16, 0.02, 0.16, MALZEME.pirinc, [x, -0.25, 0.98])
        kutuKoy(g, 0.13, 0.24, 0.13, m, [x, -0.38, 0.98], { golge: false })
        kutuKoy(g, 0.16, 0.02, 0.16, MALZEME.pirinc, [x, -0.51, 0.98])
        kutuKoy(g, 0.05, 0.05, 0.2, MALZEME.pirinc, [x, -0.3, 1.1])
      }
    else if (tip === 'spot')
      for (const x of tek ? [-0.24, 0, 0.24] : [-9, -6, -3, 0, 3, 6.5]) {
        silindirKoy(g, 0.07, 0.07, 0.06, MALZEME.siyah, [x, -0.03, 0])
        silindirKoy(g, 0.055, 0.055, 0.01, m, [x, -0.062, 0], { golge: false })
      }
    else {
      halkaKoy(g, 0.42, 0.03, MALZEME.pirinc, [0, -0.3, 0], { don: [P / 2, 0, 0], seg: 64 })
      halkaKoy(g, 0.42, 0.018, m, [0, -0.328, 0], { don: [P / 2, 0, 0], seg: 64, golge: false })
      silindirKoy(g, 0.05, 0.05, 0.03, MALZEME.pirinc, [0, -0.015, 0])
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * P
        boruKoy(
          g,
          [
            [Math.cos(a) * 0.42, -0.3, Math.sin(a) * 0.42],
            [0, 0, 0]
          ],
          0.003,
          MALZEME.pirinc,
          { seg: 2, s2: 4 }
        )
      }
    }
    return {
      g,
      odak: tip === 'fener' ? [4.6, -0.4, 1] : tip === 'spot' ? [0, 0, 0] : 0,
      tik(s, t, dt) {
        m.emissive.set(s.renk)
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? 0.6 + (s.bri / 100) * 2.4 : 0, dt, 6)
      }
    }
  },
  // Duvar televizyonu: açılınca seçilen kanalın görüntüsü ekrana çizilir
  tv() {
    const g = new THREE.Group()
    kutuKoy(g, 1.72, 0.98, 0.035, MALZEME.siyah, [0, 0, 0], { r: 0.01 })
    kutuKoy(g, 0.5, 0.3, 0.05, MALZEME.mat, [0, 0, -0.04])
    const t = tuval(1024, 576, () => 0),
      m = ekranMat(t)
    duzlemKoy(g, 1.68, 0.94, m, [0, 0, 0.0185], { uv: 1, dyn: true })
    const l = led(g, [0.8, -0.478, 0.02], 0.004, '#e2c08e')
    let son = -1,
      g1 = 0
    const ciz = {
      belgesel(c, w, h, z) {
        const s = c.createLinearGradient(0, 0, 0, h)
        s.addColorStop(0, '#274a73')
        s.addColorStop(0.5, '#e9b07a')
        s.addColorStop(0.52, '#2c6a86')
        s.addColorStop(1, '#0c2c44')
        c.fillStyle = s
        c.fillRect(0, 0, w, h)
        for (let k = 0; k < 3; k++) {
          c.fillStyle = ['#5b5f78', '#3f4a63', '#27344b'][k]
          c.beginPath()
          c.moveTo(0, h * 0.52)
          for (let x = 0; x <= w; x += 8)
            c.lineTo(
              x,
              h *
                (0.52 -
                  (0.22 - k * 0.06) *
                    Math.abs(Math.sin(x * 0.004 * (k + 1) + k * 2 + z * 0.02)) *
                    (0.6 + 0.4 * Math.sin(x * 0.017 + k)))
            )
          c.lineTo(w, h * 0.52)
          c.fill()
        }
        for (let i = 0; i < 40; i++) {
          c.fillStyle = `rgba(255,220,180,${0.1 + 0.2 * Math.random()})`
          c.fillRect(w * (0.3 + 0.4 * Math.random()), h * (0.53 + 0.45 * Math.random()), 40 + Math.random() * 70, 2)
        }
        yazi(c, T(['Akdeniz Kıyıları', 'Mediterranean Coasts']), 50, h - 60, 34, '#fff', SERIF, 'left')
      },
      film(c, w, h, z) {
        c.fillStyle = '#05070c'
        c.fillRect(0, 0, w, h)
        const x = w * 0.5 + Math.sin(z * 0.3) * 60,
          s = c.createRadialGradient(x, h * 0.55, 10, x, h * 0.55, w * 0.5)
        s.addColorStop(0, '#f0b878')
        s.addColorStop(0.3, '#8a4a2c')
        s.addColorStop(1, '#0b0e1a')
        c.fillStyle = s
        c.fillRect(0, h * 0.12, w, h * 0.76)
        c.fillStyle = '#0a0a10'
        for (let i = 0; i < 5; i++) {
          const a = w * (0.16 + i * 0.17)
          c.fillRect(a - 16, h * 0.3, 32, h * 0.58)
          c.fillRect(a - 26, h * 0.27, 52, 16)
        }
        c.fillRect(0, h * 0.2, w, 34)
        c.beginPath()
        c.arc(x, h * 0.72, 12, 0, 7)
        c.fill()
        c.fillRect(x - 13, h * 0.74, 26, h * 0.14)
      },
      muzik(c, w, h, z) {
        c.fillStyle = '#14233a'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 48; i++) {
          const a = (Math.sin(z * 3 + i * 0.5) * 0.5 + 0.5) * (Math.sin(z * 1.7 + i * 1.3) * 0.5 + 0.5)
          c.fillStyle = i % 4 ? '#c2965a' : '#f3ead9'
          c.fillRect(110 + i * 17, h * 0.72 - a * 250, 9, 8 + a * 250)
        }
        yazi(c, T(['Akşam piyanosu', 'Evening piano']), w / 2, h * 0.84, 34, '#f3ead9', SERIF)
      },
      ev(c, w, h) {
        c.fillStyle = '#0e1a2b'
        c.fillRect(0, 0, w, h)
        yazi(c, T(['Akıllı Ev', 'Smart Home']), 60, 76, 46, '#e2c08e', SERIF, 'left')
        const l = [
          [T(['Sıcaklık', 'Temperature']), '22,4°'],
          [T(['Güneş', 'Solar']), '4,2 kW'],
          [T(['Kapı', 'Door']), T(['Kilitli', 'Locked'])],
          [T(['Hava', 'Air']), T(['Temiz', 'Clean'])]
        ]
        l.forEach(([a, b], i) => {
          const x = 60 + (i % 2) * 460,
            y = 150 + (i >> 1) * 195
          c.fillStyle = '#1a2c47'
          c.beginPath()
          c.roundRect(x, y, 440, 170, 22)
          c.fill()
          yazi(c, a, x + 30, y + 46, 28, '#a9b5c6', undefined, 'left')
          yazi(c, b, x + 30, y + 112, 54, '#f3ead9', SERIF, 'left')
        })
      }
    }
    return {
      g,
      tik(s, z, dt) {
        g1 = yaklas(g1, s.on ? 0.35 + (0.65 * s.bri) / 100 : 0, dt, 5)
        m.color.setScalar(Math.max(0.012, g1))
        l.emissiveIntensity = s.on ? 2 : 0.3
        if (s.on && z - son > 0.2) {
          son = z
          const k = s.kaynak === 'hdmi1' ? 'film' : s.kaynak === 'hdmi2' ? 'ev' : s.app
          t.ciz((c, w, h) => ciz[k](c, w, h, z))
        }
      }
    }
  },
  // Televizyonun altındaki hoparlör: ses yükseldikçe ışık çubukları daha çok oynar
  soundbar() {
    const g = new THREE.Group(),
      m = isikliMalzeme('#e2c08e', 0)
    kutuKoy(g, 1.2, 0.07, 0.1, MALZEME.mat, [0, 0, 0], { r: 0.03, seg: 4 })
    kutuKoy(g, 1.12, 0.045, 0.004, MALZEME.siyah, [0, 0, 0.051])
    const h = []
    for (let i = 0; i < 16; i++)
      h.push(kutuKoy(g, 0.03, 0.006, 0.004, m, [-0.45 + i * 0.06, 0, 0.055], { dyn: true, golge: false }))
    const p = parcacik(g, 10, [0, 0.05, 0.05], {
      renk: '#e2c08e',
      boy: 0.02,
      hiz: [0, 0.14, 0.05],
      yay: [0.5, 0, 0.02],
      omur: 2.2,
      op: 0.6,
      ek: true
    })
    return {
      g,
      tik(s, t, dt) {
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? 2.2 : 0, dt)
        h.forEach((b, i) => {
          b.scale.y = s.on ? 1 + (5 * Math.abs(Math.sin(t * (4 + (i % 5)) + i)) * s.ses) / 100 : 1
        })
        p(s.on, dt)
      }
    }
  },
  // Kemerli pencerenin perdesi: iki kanat açıklık yüzdesine göre toplanır
  perde(c, tek) {
    if (tek) c = { ...c, gen: 3.1 }
    const g = new THREE.Group(),
      w = c?.gen || 2.4,
      h = 2.72
    silindirKoy(g, 0.018, 0.018, w + 0.2, MALZEME.pirinc, [0, 2.8, 0], { don: [0, 0, P / 2], seg: 12 })
    for (const x of [-1, 1]) kureKoy(g, 0.035, MALZEME.pirinc, [x * (w / 2 + 0.1), 2.8, 0])
    const tul = ozelMalzeme('#f6efe2', 0.95, 0, { transparent: true, opacity: 0.55, side: 2, depthWrite: false }),
      kar = ozelMalzeme('#2a3f63', 0.9, 0, { side: 2 }),
      p = [-1, 1].map(y => {
        const d = hareketliGrup(g, [(y * w) / 2, 0, 0])
        const k = kumas(d, w / 2, h, tul, [(-y * w) / 4, h / 2 + 0.06, 0])
        return [d, k]
      })
    let a = -1
    return {
      g,
      tik(s, t, dt) {
        const eski = a
        a = a < 0 ? s.acik / 100 : yaklas(a, s.acik / 100, dt, 2.2)
        p.forEach(([d, k], i) => {
          d.scale.x = 1 - a * 0.86
          k.material = s.kumas === 'karart' ? kar : tul
          k.castShadow = s.kumas === 'karart'
          d.position.z = Math.sin(t * 0.7 + i) * 0.006
        })
        return Math.abs(eski - a) > 0.0015
      }
    }
  },
  // Duvar kliması: kanat açılır, üflediği hava şeritlerle görünür
  klima() {
    const g = new THREE.Group()
    kutuKoy(g, 0.95, 0.29, 0.2, MALZEME.beyaz, [0, 0, 0.1], { r: 0.05, seg: 4 })
    kutuKoy(g, 0.86, 0.012, 0.12, MALZEME.gri, [0, 0.146, 0.1])
    const k = hareketliGrup(g, [0, -0.1, 0.17])
    kutuKoy(k, 0.84, 0.012, 0.085, MALZEME.beyaz, [0, 0, 0.035], { r: 0.005 })
    kutuKoy(g, 0.84, 0.02, 0.08, MALZEME.siyah, [0, -0.122, 0.12])
    const t = tuval(128, 64, () => 0),
      e = ekranMat(t)
    duzlemKoy(g, 0.12, 0.06, e, [0.36, 0.02, 0.202], { uv: 1, dyn: true })
    const p = parcacik(g, 70, [0, -0.14, 0.2], {
      renk: '#bfe2ff',
      boy: 0.05,
      hiz: [0, -0.5, 0.55],
      yay: [0.42, 0, 0.03],
      omur: 1.7,
      op: 0.5,
      sal: 0.06
    })
    let a = 0,
      y = ''
    const pt = g.children.at(-1).material.uniforms
    return {
      g,
      tik(s, z, dt) {
        a = yaklas(a, s.on ? 0.25 + (s.yon / 80) * 1.1 : 0, dt, 3)
        k.rotation.x = a
        pt.r.value.set(s.mod === 'isit' ? '#ffb48a' : '#bfe2ff')
        p(s.on, dt * (0.5 + s.fan * 0.25), 0.5 + s.fan * 0.12)
        const n = s.on ? String(s.isi) : ''
        if (n !== y) {
          y = n
          t.ciz((c, w, h) => {
            c.fillStyle = '#f3f0ea'
            c.fillRect(0, 0, w, h)
            n && yazi(c, n + '°', 64, 34, 40, '#1a2c47', SERIF)
          })
        }
      }
    }
  },
  // Hava temizleyici: hız arttıkça pervanesi hızlanır, çektiği hava parçacıklarla görünür
  temizleyici() {
    const g = new THREE.Group()
    silindirKoy(g, 0.16, 0.18, 0.58, MALZEME.beyaz, [0, 0.3, 0], { seg: 48 })
    for (let i = 0; i < 12; i++)
      halkaKoy(g, 0.172 - i * 0.0005, 0.004, MALZEME.gri, [0, 0.1 + i * 0.025, 0], {
        don: [P / 2, 0, 0],
        seg: 48,
        s2: 5
      })
    silindirKoy(g, 0.14, 0.16, 0.03, MALZEME.pirinc, [0, 0.6, 0], { seg: 48 })
    const h = isikliMalzeme('#7fe0a8', 1.5)
    halkaKoy(g, 0.13, 0.006, h, [0, 0.618, 0], { don: [P / 2, 0, 0], seg: 48, golge: false })
    const f = hareketliGrup(g, [0, 0.6, 0])
    for (let i = 0; i < 7; i++)
      kutuKoy(
        f,
        0.1,
        0.004,
        0.03,
        MALZEME.siyah,
        [Math.cos((i / 7) * 2 * P) * 0.06, 0.012, Math.sin((i / 7) * 2 * P) * 0.06],
        {
          don: [0.4, (-i / 7) * 2 * P, 0]
        }
      )
    const p = parcacik(g, 26, [0, 0.62, 0], {
      renk: '#dff3ea',
      boy: 0.05,
      hiz: [0, 0.4, 0],
      yay: [0.09, 0, 0.09],
      omur: 2,
      op: 0.35
    })
    return {
      g,
      tik(s, t, dt) {
        h.emissiveIntensity = s.on ? 1.8 : 0
        if (s.on) f.rotation.y += dt * s.hiz * 5
        p(s.on, dt * (0.5 + s.hiz * 0.2))
      }
    }
  },
  // Elektrikli şömine: alevin boyu ayarlanır, odayı titreyerek aydınlatır
  somine() {
    const g = new THREE.Group()
    kutuKoy(g, 1.9, 0.62, 0.1, MALZEME.lacivertMermer, [0, 0, -0.06])
    kutuKoy(g, 1.5, 0.36, 0.02, MALZEME.siyah, [0, 0, 0])
    kutuKoy(g, 1.6, 0.03, 0.06, MALZEME.pirinc, [0, 0.2, 0.01])
    kutuKoy(g, 1.6, 0.03, 0.06, MALZEME.pirinc, [0, -0.2, 0.01])
    for (const x of [-0.79, 0.79]) kutuKoy(g, 0.03, 0.42, 0.06, MALZEME.pirinc, [x, 0, 0.01])
    for (let i = 0; i < 18; i++)
      kureKoy(g, 0.03 + (i % 3) * 0.008, MALZEME.gri, [-0.66 + i * 0.078, -0.16, 0.03], { seg: 8, seg2: 6 })
    const u = { t: { value: 0 }, a: { value: 0 }, h: { value: 0.6 } },
      a = new THREE.Mesh(
        new THREE.PlaneGeometry(1.46, 0.34),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: u,
          vertexShader:
            'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec2 v;uniform float t,a,h;float r(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}void main(){vec2 p=vec2(v.x*13.,v.y*3.2/h);float k=n(p-vec2(0.,t*2.3))*.6+n(p*2.1-vec2(0.,t*3.9))*.4;float y=v.y/h;float f=smoothstep(0.,.42,k*1.35-y*1.02)*smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x);vec3 c=mix(vec3(1.,.24,.03),vec3(1.,.83,.36),smoothstep(.2,.95,f-y*.45));c=mix(c,vec3(.2,.35,1.),smoothstep(.12,.0,y)*.5);gl_FragColor=vec4(c*1.7,f*a);}'
        })
      )
    a.position.set(0, 0.01, 0.035)
    a.userData.dyn = true
    g.add(a)
    const p = parcacik(g, 18, [0, 0, 0.06], {
      renk: '#ff9a40',
      boy: 0.012,
      hiz: [0, 0.22, 0.02],
      yay: [0.7, 0, 0.01],
      omur: 1.6,
      op: 1,
      ek: true
    })
    return {
      g,
      tik(s, z, dt) {
        u.t.value += dt
        u.a.value = yaklas(u.a.value, s.on ? 1 : 0, dt, 2.5)
        u.h.value = yaklas(u.h.value, 0.25 + (s.alev / 100) * 0.75, dt)
        a.visible = u.a.value > 0.01
        p(s.on, dt)
      }
    }
  },
  // Robot süpürge: odada dolaşır, kapatılınca istasyonuna döner
  robot() {
    const g = new THREE.Group(),
      r = hareketliGrup(g, [0, 0, 0])
    silindirKoy(r, 0.17, 0.175, 0.075, MALZEME.beyaz, [0, 0.05, 0], { seg: 48 })
    silindirKoy(r, 0.06, 0.06, 0.025, MALZEME.siyah, [0, 0.1, 0], { seg: 32 })
    halkaKoy(r, 0.172, 0.006, MALZEME.pirinc, [0, 0.06, 0], { don: [P / 2, 0, 0], seg: 48 })
    const l = isikliMalzeme('#7fb8ff', 1)
    halkaKoy(r, 0.05, 0.004, l, [0, 0.113, 0], { don: [P / 2, 0, 0], golge: false })
    const f = hareketliGrup(r, [0.13, 0.012, 0.1])
    for (let i = 0; i < 3; i++) kutuKoy(f, 0.12, 0.003, 0.008, MALZEME.gri, [0, 0, 0], { don: [0, (i * P) / 3, 0] })
    kutuKoy(g, 0.24, 0.2, 0.1, MALZEME.beyaz, [0, 0.1, 0.25], { r: 0.03 })
    let z = 0,
      a = 0
    return {
      g,
      tik(s, t, dt) {
        a = yaklas(a, s.on ? 1 : 0, dt, 1.5)
        if (s.on) {
          z += dt * (s.guc === 'turbo' ? 0.75 : s.guc === 'sessiz' ? 0.3 : 0.5)
          f.rotation.y += dt * 14
        }
        const x = -Math.sin(z * 0.5) * 1.5 * a,
          y = -(1 - Math.cos(z * 0.37)) * 0.42 * a
        const dx = x - r.position.x,
          dy = y - r.position.z
        if (Math.hypot(dx, dy) > 0.0005) r.rotation.y = Math.atan2(dx, dy)
        r.position.set(x, 0, y)
        l.emissiveIntensity = s.on ? 2 + Math.sin(t * 4) : 0.6
      }
    }
  },
  // Duvar termostatı: ortada hedef sıcaklık, çevresinde onu gösteren yay
  termostat() {
    const g = new THREE.Group()
    silindirKoy(g, 0.062, 0.066, 0.022, MALZEME.pirinc, [0, 0, 0.011], { don: [P / 2, 0, 0], seg: 64 })
    const t = tuval(256, 256, () => 0)
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.056, 48), ekranMat(t))
    d.position.z = 0.0235
    d.userData.dyn = true
    g.add(d)
    let y = ''
    return {
      g,
      b: 5,
      tik(s) {
        const n = s.on + '|' + s.isi + s.mod
        if (n === y) return
        y = n
        t.ciz((c, w) => {
          c.fillStyle = '#0b1320'
          c.fillRect(0, 0, w, w)
          if (!s.on) return
          const k = (s.isi - 14) / 14
          c.lineWidth = 12
          c.lineCap = 'round'
          c.strokeStyle = '#24364f'
          c.beginPath()
          c.arc(128, 128, 104, 2.3, 7.1)
          c.stroke()
          c.strokeStyle = s.mod === 'eko' ? '#7fc49a' : '#e0a05c'
          c.beginPath()
          c.arc(128, 128, 104, 2.3, 2.3 + 4.8 * k)
          c.stroke()
          yazi(c, String(s.isi).replace('.', ','), 124, 124, 86, '#f3ead9', SERIF)
          yazi(c, '°C', 128, 188, 24, '#a9b5c6')
        })
      }
    }
  },
  // Sesli asistan Defne: konuşurken ışık halkası dalgalanır
  asistan() {
    const g = new THREE.Group()
    silindirKoy(g, 0.05, 0.055, 0.12, MALZEME.keten, [0, 0.065, 0], { seg: 40 })
    silindirKoy(g, 0.056, 0.056, 0.012, MALZEME.pirinc, [0, 0.006, 0], { seg: 40 })
    silindirKoy(g, 0.05, 0.05, 0.01, MALZEME.siyah, [0, 0.13, 0], { seg: 40 })
    const h = isikliMalzeme('#7fc6ff', 1)
    halkaKoy(g, 0.044, 0.004, h, [0, 0.137, 0], { don: [P / 2, 0, 0], seg: 48, golge: false, dyn: true })
    const r = g.children.at(-1)
    return {
      g,
      b: 3,
      tik(s, t) {
        const d = s._dinle && sn(s._dinle) < 4
        h.emissiveIntensity = s.on ? (d ? 3 + Math.sin(t * 12) * 2 : 1.2) : 0
        h.emissive.setHSL(d ? ((t * 0.3) % 1) * 0.12 + 0.06 : 0.56, 0.8, 0.6)
        r.scale.setScalar(d ? 1 + Math.sin(t * 9) * 0.05 : 1)
      }
    }
  },
  // Dijital çerçeve: seçilen tabloyu gösterir
  cerceve() {
    const g = new THREE.Group()
    kutuKoy(g, 1, 0.72, 0.035, MALZEME.ceviz, [0, 0, 0.018], { r: 0.006 })
    kutuKoy(g, 0.9, 0.62, 0.004, MALZEME.beyazMat, [0, 0, 0.037])
    const t = tuval(768, 512, () => 0),
      m = ekranMat(t)
    duzlemKoy(g, 0.8, 0.53, m, [0, 0, 0.0405], { uv: 1, dyn: true })
    let y = ''
    const c4 = [
      (c, w, h) => {
        const s = c.createLinearGradient(0, 0, 0, h)
        s.addColorStop(0, '#f0c994')
        s.addColorStop(0.48, '#d98d62')
        s.addColorStop(0.5, '#3d6f86')
        s.addColorStop(1, '#12324a')
        c.fillStyle = s
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#fbe3b8'
        c.beginPath()
        c.arc(w * 0.64, h * 0.42, 46, 0, 7)
        c.fill()
        for (let i = 0; i < 260; i++) {
          c.fillStyle = `rgba(255,226,180,${Math.random() * 0.35})`
          const y = h * (0.51 + Math.random() * 0.46),
            k = (y / h - 0.5) * 2
          c.fillRect(w * 0.64 + (Math.random() - 0.5) * 420 * (k + 0.2), y, 14 + 60 * k, 3)
        }
        c.fillStyle = '#2b3d55'
        c.beginPath()
        c.moveTo(0, h * 0.5)
        for (let x = 0; x < w * 0.5; x += 6)
          c.lineTo(x, h * 0.5 - (1 - x / (w * 0.5)) * 130 * (0.7 + 0.3 * Math.sin(x * 0.05)))
        c.lineTo(w * 0.5, h * 0.5)
        c.fill()
      },
      (c, w, h) => {
        c.fillStyle = '#e8dcc6'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 5; i++) {
          const r = 210 - i * 38
          c.fillStyle = ['#b98a55', '#1a2c47', '#d9c3a0', '#8a5a3a', '#f4ebda'][i]
          c.beginPath()
          c.arc(w / 2, h * 0.52, r, P, 0)
          c.lineTo(w / 2 + r, h)
          c.lineTo(w / 2 - r, h)
          c.fill()
        }
      },
      (c, w, h) => {
        c.fillStyle = '#12202f'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 70; i++) {
          c.strokeStyle = `rgba(${190 + (i % 30)},${140 + (i % 40)},80,${0.15 + (i % 7) * 0.08})`
          c.lineWidth = 1 + (i % 5)
          c.beginPath()
          c.moveTo(0, h * (0.2 + i * 0.01))
          c.bezierCurveTo(
            w * 0.3,
            h * (Math.sin(i * 0.13) + 0.5),
            w * 0.6,
            h * (Math.cos(i * 0.11) * 0.8 + 0.5),
            w,
            h * (0.15 + i * 0.011)
          )
          c.stroke()
        }
      },
      (c, w, h) => {
        c.fillStyle = '#081120'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 180; i++) {
          c.fillStyle = `rgba(255,250,235,${Math.random()})`
          c.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2)
        }
        c.fillStyle = '#f1e7cd'
        c.beginPath()
        c.arc(w * 0.7, h * 0.28, 40, 0, 7)
        c.fill()
        c.fillStyle = '#081120'
        c.beginPath()
        c.arc(w * 0.68, h * 0.26, 36, 0, 7)
        c.fill()
        c.fillStyle = '#142640'
        for (let i = 0; i < 9; i++) c.fillRect(60 + i * 76, h * 0.55, 22, h * 0.4)
        c.fillRect(30, h * 0.5, w - 60, 28)
      }
    ]
    return {
      g,
      tik(s, z, dt) {
        m.color.setScalar(yaklas(m.color.r, s.on ? 0.3 + s.bri / 140 : 0.02, dt))
        const n = '' + s.eser
        if (n !== y) {
          y = n
          t.ciz(c4[s.eser])
        }
      }
    }
  },
  // Akıllı priz: çalışırken ışığı yanar
  priz() {
    const g = new THREE.Group()
    kutuKoy(g, 0.085, 0.085, 0.012, MALZEME.beyaz, [0, 0, 0.006], { r: 0.012 })
    silindirKoy(g, 0.03, 0.032, 0.03, MALZEME.beyaz, [0, 0, 0.025], { don: [P / 2, 0, 0], seg: 40 })
    silindirKoy(g, 0.006, 0.006, 0.004, MALZEME.siyah, [-0.01, 0, 0.041], { don: [P / 2, 0, 0], seg: 10 })
    silindirKoy(g, 0.006, 0.006, 0.004, MALZEME.siyah, [0.01, 0, 0.041], { don: [P / 2, 0, 0], seg: 10 })
    const h = isikliMalzeme('#7fe0a8', 1)
    halkaKoy(g, 0.031, 0.002, h, [0, 0, 0.04], { golge: false })
    return {
      g,
      b: 5,
      tik(s) {
        h.emissiveIntensity = s.on ? 2 : 0
      }
    }
  },
  // Koltuğun kırlentleri: düzenli dizilir ya da dağılır
  yastik() {
    const g = new THREE.Group(),
      y = []
    for (const [x, mt] of [
      [-0.72, 'kadife'],
      [-0.3, 'bukle'],
      [0.75, 'karamel']
    ]) {
      const d = hareketliGrup(g, [x, 0.22, -0.02])
      kirlent(d, 0.47, 0.47, 0.2, MALZEME[mt])
      y.push([d, x])
    }
    let a = -1
    return {
      g,
      tik(s, t, dt) {
        a = a < 0 ? +!s.duzen : yaklas(a, s.duzen ? 0 : 1, dt, 3.5)
        y.forEach(([d, x], i) => {
          const h = Math.sin(a * P) * 0.25
          d.position.set(
            x + a * [0.2, -0.1, 0.3][i],
            0.22 - a * [0.12, 0.02, 0.5][i] + h,
            -0.02 + a * [0.1, 0.25, 0.78][i]
          )
          d.rotation.set(-0.22 + a * [-1.2, 0.3, -1.3][i], a * [0.5, -0.8, 1.1][i], a * [0.2, 0.6, 0.4][i])
        })
      }
    }
  },
  // Satranç takımı: hamle ayarı ilerledikçe taşlar yerine gider
  satranc() {
    const g = new THREE.Group(),
      b = MALZEME.seramik,
      k = MALZEME.lacivert
    kutuKoy(g, 0.42, 0.022, 0.42, MALZEME.ceviz, [0, 0.011, 0], { r: 0.006 })
    const t = tuval(256, 256, c => {
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          c.fillStyle = (i + j) % 2 ? '#3a2a20' : '#e7d8be'
          c.fillRect(i * 32, j * 32, 32, 32)
        }
    })
    duzlemKoy(g, 0.38, 0.38, new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 }), [0, 0.0226, 0], {
      don: [-P / 2, 0, 0],
      uv: 1
    })
    const tas = (m, h, x, z, tip) => {
      const d = hareketliGrup(g, [-0.166 + x * 0.0475, 0.023, -0.166 + z * 0.0475])
      tornaKoy(
        d,
        [
          [0, 0],
          [0.016, 0],
          [0.016, 0.006],
          [0.009, 0.012],
          [0.006, h * 0.7],
          [0.011, h * 0.74],
          [0.008, h * 0.82],
          [0.011, h * 0.93],
          [0, h]
        ],
        m,
        [0, 0, 0],
        { seg: 14 }
      )
      if (tip) kutuKoy(d, 0.004, 0.012, 0.004, m, [0, h + 0.004, 0])
      return d
    }
    const o = []
    for (let i = 0; i < 8; i++) {
      const h = [0.045, 0.05, 0.054, 0.062, 0.066, 0.054, 0.05, 0.045][i]
      tas(b, h, i, 0, i === 4)
      tas(k, h, i, 7, i === 4)
      o.push(tas(b, 0.034, i, 1), tas(k, 0.034, i, 6))
    }
    const hm = [
      [8, 3],
      [5, 4],
      [4, 2],
      [7, 5]
    ]
    return {
      g,
      b: 2,
      tik(s, z, dt) {
        o.forEach((d, i) => {
          const n = hm.findIndex(h => h[0] === i),
            gt = n >= 0 && s.hamle > n,
            hz = -0.166 + (gt ? hm[n][1] : i % 2 ? 6 : 1) * 0.0475,
            f = hz - d.position.z
          d.position.z = yaklas(d.position.z, hz, dt, 4)
          d.position.y = 0.023 + Math.min(0.04, Math.abs(f) * 0.8)
        })
      }
    }
  },
  // Mermer büst, kaidesi ve spotu
  bust() {
    const g = new THREE.Group()
    silindirKoy(g, 0.2, 0.2, 0.06, MALZEME.mermerMat, [0, 1, 0], { seg: 40 })
    silindirKoy(g, 0.17, 0.17, 0.86, MALZEME.traverten, [0, 0.52, 0], { seg: 40 })
    silindirKoy(g, 0.22, 0.23, 0.09, MALZEME.mermerMat, [0, 0.045, 0], { seg: 40 })
    const m = isikliMalzeme('#ffe0b0', 0)
    silindirKoy(g, 0.05, 0.05, 0.01, m, [0, 1.035, 0.14], { golge: false })
    const y = model(g, 'marble_bust_01', [0, 1.03, 0], 0, 1.15)
    return {
      g,
      y,
      tik(s, t, dt) {
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? 4 : 0, dt)
      }
    }
  },

  // --- Mutfak ---
  // Kahve makinesi: fincan gelir, kahve akar, bitince buharı tüter
  kahve() {
    const g = new THREE.Group()
    kutuKoy(g, 0.3, 0.4, 0.16, MALZEME.lacivert, [0, 0.2, -0.1], { r: 0.025, seg: 4 })
    kutuKoy(g, 0.3, 0.1, 0.36, MALZEME.lacivert, [0, 0.36, 0.0], { r: 0.025, seg: 4 })
    kutuKoy(g, 0.3, 0.045, 0.36, MALZEME.celik, [0, 0.022, 0], { r: 0.01 })
    kutuKoy(g, 0.25, 0.006, 0.16, MALZEME.siyah, [0, 0.047, 0.08])
    for (let i = 0; i < 9; i++) kutuKoy(g, 0.25, 0.004, 0.004, MALZEME.krom, [0, 0.051, 0.01 + i * 0.018])
    kutuKoy(g, 0.305, 0.012, 0.365, MALZEME.pirinc, [0, 0.305, 0])
    silindirKoy(g, 0.035, 0.03, 0.05, MALZEME.krom, [0, 0.285, 0.08], { seg: 32 })
    for (const x of [-0.012, 0.012]) silindirKoy(g, 0.005, 0.004, 0.02, MALZEME.krom, [x, 0.255, 0.08], { seg: 10 })
    tornaKoy(
      g,
      [
        [0, 0],
        [0.09, 0],
        [0.075, 0.0],
        [0.095, 0.09],
        [0.09, 0.09],
        [0.07, 0.005]
      ],
      MALZEME.cam,
      [0, 0.41, -0.05]
    )
    silindirKoy(g, 0.09, 0.09, 0.01, MALZEME.siyah, [0, 0.505, -0.05], { seg: 32 })
    {
      const cek = ozelMalzeme('#3b2012', 0.45)
      for (let i = 0; i < 70; i++)
        kureKoy(
          g,
          0.0075,
          cek,
          [
            Math.cos(i * 2.4) * 0.066 * Math.sqrt(i / 70),
            0.416 + ((i * 7) % 5) * 0.006,
            -0.05 + Math.sin(i * 2.4) * 0.066 * Math.sqrt(i / 70)
          ],
          { seg: 7, seg2: 5 }
        )
    }
    boruKoy(
      g,
      [
        [0.13, 0.31, 0.13],
        [0.15, 0.3, 0.17],
        [0.15, 0.2, 0.18],
        [0.15, 0.14, 0.17]
      ],
      0.005,
      MALZEME.krom
    )
    silindirKoy(g, 0.013, 0.013, 0.035, MALZEME.siyah, [0.15, 0.2, 0.18], { seg: 14 })
    const t = tuval(320, 128, () => 0),
      e = ekranMat(t)
    duzlemKoy(g, 0.15, 0.06, e, [-0.04, 0.36, 0.1815], { uv: 1, dyn: true })
    silindirKoy(g, 0.02, 0.02, 0.014, MALZEME.pirinc, [0.1, 0.36, 0.187], { don: [P / 2, 0, 0], seg: 28 })
    const f = hareketliGrup(g, [0, 0.053, 0.08])
    tornaKoy(
      f,
      [
        [0, 0],
        [0.024, 0],
        [0.03, 0.004],
        [0.04, 0.03],
        [0.043, 0.062],
        [0.041, 0.062],
        [0.037, 0.03],
        [0.026, 0.008],
        [0, 0.006]
      ],
      MALZEME.seramik,
      [0, 0, 0],
      { seg: 36 }
    )
    halkaKoy(f, 0.018, 0.0045, MALZEME.seramik, [0.052, 0.034, 0], { seg: 24, yay: P * 2 })
    const sv = new THREE.MeshStandardMaterial({ color: '#4a2814', roughness: 0.25 }),
      sm = silindirKoy(f, 0.038, 0.038, 0.002, sv, [0, 0.01, 0], { seg: 32, dyn: true, golge: false })
    const ak = isikliMalzeme('#5a3018', 0.05)
    ak.color.set('#5a3018')
    const ck = silindirKoy(g, 0.0035, 0.0035, 1, ak, [0, 0.18, 0.08], { seg: 8, dyn: true, golge: false })
    const p = parcacik(g, 30, [0, 0.12, 0.08], {
      boy: 0.055,
      hiz: [0, 0.13, 0],
      yay: [0.02, 0, 0.02],
      omur: 2.4,
      op: 0.4,
      sal: 0.02
    })
    let y = ''
    const R = {
      espresso: ['#3a1d0d', 0.5],
      latte: ['#b98a5e', 0.9],
      americano: ['#2e170b', 0.88],
      kapucino: ['#e3c9a3', 0.92],
      turk: ['#2a1409', 0.6]
    }
    return {
      g,
      b: 1.4,
      tik(s, z, dt) {
        const q = sn(s._brew),
          o = { kucuk: 0.75, orta: 1, buyuk: 1.22 }[s.boy],
          doluyor = q > 1 && q < 7,
          k = q < 1e8 ? yumusak((q - 1) / 6) : 0
        f.scale.setScalar(yaklas(f.scale.x, o, dt))
        const [r, h] = R[s.cesit]
        sv.color.lerpColors(new THREE.Color('#3a1d0d'), new THREE.Color(r), k)
        sm.visible = k > 0.01
        sm.position.y = 0.01 + 0.05 * h * k
        sm.scale.setScalar(0.66 + 0.34 * k)
        sm.scale.y = 1
        ck.visible = doluyor
        const ust = 0.248,
          al = 0.053 + sm.position.y * o
        ck.scale.set(1 + Math.sin(z * 40) * 0.15, ust - al, 1)
        ck.position.y = (ust + al) / 2
        p(k > 0.25 && q < 60, dt)
        const n = s.on + s.cesit + (q < 7 ? 'h' + Math.floor(q * 4) : q < 30 ? 'ok' : '')
        if (n !== y) {
          y = n
          t.ciz((c, w, h) => {
            c.fillStyle = '#0b1320'
            c.fillRect(0, 0, w, h)
            if (!s.on) return
            yazi(
              c,
              T(
                {
                  espresso: ['Espresso', 'Espresso'],
                  latte: ['Latte', 'Latte'],
                  americano: ['Americano', 'Americano'],
                  kapucino: ['Cappuccino', 'Cappuccino'],
                  turk: ['Türk kahvesi', 'Turkish coffee']
                }[s.cesit]
              ),
              w / 2,
              46,
              34,
              '#e2c08e',
              SERIF
            )
            if (q < 7) {
              c.fillStyle = '#24364f'
              c.fillRect(40, 84, 240, 10)
              c.fillStyle = '#e2c08e'
              c.fillRect(40, 84, 240 * k, 10)
            } else yazi(c, T(q < 30 ? ['Afiyet olsun', 'Enjoy'] : ['Hazır', 'Ready']), w / 2, 90, 24, '#a9b5c6')
          })
        }
      }
    }
  },
  // Buzdolabı: kapılar açılır, içindeki ürünler ve ışık görünür
  buzdolabi() {
    const g = new THREE.Group(),
      w = 0.92,
      h = 2.05,
      d = 0.64,
      iç = isikliMalzeme('#f4f8ff', 0.12)
    iç.color.set('#eef2f4')
    for (const [a, b, c, x, y, z] of [
      [w, 0.04, d, 0, h - 0.02, 0],
      [w, 0.04, d, 0, 0.02, 0],
      [0.04, h, d, -w / 2 + 0.02, h / 2, 0],
      [0.04, h, d, w / 2 - 0.02, h / 2, 0],
      [w, h, 0.03, 0, h / 2, -d / 2 + 0.015],
      [w, 0.04, d - 0.04, 0, 0.72, 0]
    ])
      kutuKoy(g, a, b, c, MALZEME.celik, [x, y, z])
    kutuKoy(g, w - 0.09, h - 0.82, 0.01, iç, [0, 1.38, -d / 2 + 0.04], { golge: false })
    for (const y of [0.98, 1.25, 1.52, 1.78]) kutuKoy(g, w - 0.1, 0.01, d - 0.14, MALZEME.cam, [0, y, -0.02])
    const ur = hareketliGrup(g),
      yy = []
    const ek = (y, f) => {
      const q = hareketliGrup(ur, y)
      f(q)
      return q
    }
    ek([-0.3, 0.99, 0], q => {
      for (const x of [0, 0.09]) {
        kutuKoy(q, 0.07, 0.17, 0.07, MALZEME.beyaz, [x, 0.085, 0])
        kalipKoy(
          q,
          new THREE.Shape([new THREE.Vector2(-0.035, 0), new THREE.Vector2(0.035, 0), new THREE.Vector2(0, 0.045)]),
          0.07,
          MALZEME.lacivert,
          [x, 0.17, -0.035]
        )
      }
    })
    ek([0.15, 0.99, 0], q => {
      kutuKoy(q, 0.28, 0.04, 0.12, MALZEME.gri, [0, 0.02, 0], { r: 0.01 })
      for (let i = 0; i < 10; i++)
        kureKoy(q, 0.022, MALZEME.karamel, [-0.11 + (i % 5) * 0.055, 0.05, i < 5 ? -0.03 : 0.03], { seg: 12, seg2: 10 })
    })
    ek([-0.24, 1.26, 0], q => kutuKoy(q, 0.18, 0.08, 0.12, MALZEME.beyazMat, [0, 0.04, 0], { r: 0.015 }))
    const dm = ozelMalzeme('#c23a2a', 0.25)
    ek([0.16, 1.26, 0], q => {
      for (let i = 0; i < 6; i++)
        kureKoy(q, 0.035, dm, [-0.1 + (i % 3) * 0.075, 0.035, i < 3 ? -0.04 : 0.04], { seg: 14, seg2: 10 })
    })
    for (let i = 0; i < 5; i++)
      ek([-0.3 + i * 0.08, 1.53, 0], q =>
        tornaKoy(
          q,
          [
            [0, 0],
            [0.028, 0],
            [0.028, 0.12],
            [0.012, 0.17],
            [0.012, 0.2],
            [0, 0.2]
          ],
          i % 2 ? MALZEME.yaprak : MALZEME.su,
          [0, 0, 0],
          { seg: 16 }
        )
      )
    const y = Promise.all([
      model(ur, 'food_avocado_01', [0.12, 1.53, 0.02], 0.4, 0.9),
      model(ur, 'food_avocado_01', [0.22, 1.53, -0.02], 2, 0.9),
      model(ur, 'lemon', [0.32, 1.53, 0.04], 1, 0.9),
      model(ur, 'carrot_cake', [0.05, 1.79, -0.02], 0, 0.9)
    ])
    const kp = [-1, 1].map(s => {
      const k = hareketliGrup(g, [(s * w) / 2, 1.39, d / 2])
      kutuKoy(k, w / 2 - 0.004, h - 0.76, 0.06, MALZEME.celik, [(-s * w) / 4, 0, 0.03], { r: 0.012 })
      kutuKoy(k, 0.014, 0.9, 0.03, MALZEME.pirinc, [-s * (w / 2 - 0.05), 0, 0.085], { r: 0.006 })
      for (const r of [-0.35, 0, 0.35]) kutuKoy(k, w / 2 - 0.08, 0.05, 0.05, MALZEME.cam, [(-s * w) / 4, r, -0.03])
      return k
    })
    kutuKoy(g, w - 0.004, 0.66, 0.06, MALZEME.celik, [0, 0.36, d / 2 + 0.03], { r: 0.012 })
    kutuKoy(g, 0.6, 0.014, 0.03, MALZEME.pirinc, [0, 0.6, d / 2 + 0.085], { r: 0.006 })
    const t = tuval(256, 384, () => 0),
      e = ekranMat(t)
    duzlemKoy(kp[0], 0.2, 0.3, e, [w / 4, 0.1, 0.0612], { uv: 1, dyn: true })
    let a = 0,
      n0 = ''
    return {
      g,
      y,
      tik(s, z, dt) {
        a = yaklas(a, s.kapi ? 1 : 0, dt, 3)
        kp[0].rotation.y = -a * 1.9
        kp[1].rotation.y = a * 1.9
        ur.visible = a > 0.01
        iç.emissiveIntensity = 0.05 + a * 0.75
        const n = T(['a', 'b']) + s.isi
        if (n !== n0) {
          n0 = n
          t.ciz((c, w, h) => {
            c.fillStyle = '#0e1a2b'
            c.fillRect(0, 0, w, h)
            yazi(c, s.isi + '°', w / 2, 90, 80, '#e2c08e', SERIF)
            yazi(c, T(['Domates yarın', 'Tomatoes expire']), w / 2, 200, 24)
            yazi(c, T(['son kullanma günü', 'tomorrow']), w / 2, 232, 24)
            c.fillStyle = '#c2965a'
            c.beginPath()
            c.roundRect(48, 290, 160, 48, 24)
            c.fill()
            yazi(c, T(['Liste', 'List']), w / 2, 315, 24, '#0e1a2b')
          })
        }
      }
    }
  },
  // Fırın: kapak açılır, ısındıkça rezistans kızarır
  firin() {
    const g = new THREE.Group()
    kutuKoy(g, 0.6, 2.05, 0.6, MALZEME.ceviz, [0, 1.025, 0])
    const ic = isikliMalzeme('#ff9a4a', 0)
    for (const [y, h] of [[1.25, 0.5]]) {
      kutuKoy(g, 0.56, h, 0.03, MALZEME.siyah, [0, y, 0.305], { r: 0.01 })
      kutuKoy(g, 0.46, 0.3, 0.02, ic, [0, y - 0.05, 0.305], { golge: false })
    }
    const k = hareketliGrup(g, [0, 1, 0.325])
    kutuKoy(k, 0.55, 0.38, 0.02, MALZEME.camKoyu, [0, 0.2, 0], { r: 0.008 })
    k.children[0].material = ozelMalzeme('#0a0f18', 0.08, 0.3, { transparent: true, opacity: 0.72 })
    kutuKoy(k, 0.46, 0.016, 0.03, MALZEME.pirinc, [0, 0.35, 0.03], { r: 0.007 })
    const t = tuval(512, 96, () => 0),
      e = ekranMat(t)
    duzlemKoy(g, 0.5, 0.085, e, [0, 1.45, 0.3225], { uv: 1, dyn: true })
    const te = hareketliGrup(g, [0, 1.06, 0.26])
    kutuKoy(te, 0.42, 0.01, 0.24, MALZEME.gri, [0, 0, 0])
    for (let i = 0; i < 6; i++)
      silindirKoy(te, 0.036, 0.04, 0.02, MALZEME.karamel, [-0.13 + (i % 3) * 0.13, 0.015, i < 3 ? -0.06 : 0.06], {
        seg: 16
      })
    let a = 0,
      n0 = '',
      is = 22
    return {
      g,
      tik(s, z, dt) {
        a = yaklas(a, s.kapi ? 1 : 0, dt, 3)
        k.rotation.x = a * 1.45
        te.position.z = 0.22 + a * 0.28
        is = yaklas(is, s.on ? s.isi : 22, dt, 0.35)
        ic.emissiveIntensity = yaklas(ic.emissiveIntensity, s.on ? 0.5 + (is / 280) * 1.4 : s.kapi ? 0.2 : 0, dt)
        const n = s.on + '' + Math.round(is) + s.isi + s.tarif
        if (n !== n0) {
          n0 = n
          t.ciz((c, w, h) => {
            c.fillStyle = '#0b1320'
            c.fillRect(0, 0, w, h)
            if (s.on) {
              yazi(c, Math.round(is) + '°', 90, 50, 48, '#e2a05c', SERIF)
              yazi(c, '/ ' + s.isi + '°', 190, 54, 28, '#a9b5c6')
              yazi(c, T(is > s.isi - 4 ? ['Pişiyor', 'Baking'] : ['Isınıyor', 'Heating']), 390, 52, 28)
            } else yazi(c, new Date().toTimeString().slice(0, 5), w / 2, 52, 44, '#5d6d85', SERIF)
          })
        }
      }
    }
  },
  // Bulaşık makinesi: kapak ve sepet açılır, çalışırken ışığı yavaşça yanıp söner
  bulasik() {
    const g = new THREE.Group()
    kutuKoy(g, 0.598, 0.8, 0.55, MALZEME.mat, [0, 0.45, -0.03])
    const ic = isikliMalzeme('#cfe6ff', 0)
    kutuKoy(g, 0.52, 0.62, 0.01, ic, [0, 0.48, 0.247], { golge: false })
    const k = hareketliGrup(g, [0, 0.1, 0.25])
    kutuKoy(k, 0.59, 0.74, 0.035, MALZEME.ceviz, [0, 0.37, 0.02], { r: 0.004 })
    kutuKoy(k, 0.5, 0.014, 0.03, MALZEME.pirinc, [0, 0.68, 0.05], { r: 0.006 })
    const l = isikliMalzeme('#7fb8ff', 0)
    kutuKoy(k, 0.06, 0.004, 0.004, l, [0.2, 0.735, 0.04], { golge: false })
    const r = hareketliGrup(g, [0, 0.42, 0.0])
    kutuKoy(r, 0.5, 0.012, 0.4, MALZEME.gri, [0, 0, 0])
    for (let i = 0; i < 9; i++)
      silindirKoy(r, 0.1, 0.1, 0.008, MALZEME.seramik, [-0.2 + i * 0.05, 0.11, 0], {
        don: [0, 0, P / 2 + 0.15],
        seg: 24
      })
    let a = 0
    const p = parcacik(g, 18, [0, 0.8, 0.3], {
      boy: 0.06,
      hiz: [0, 0.18, 0.05],
      yay: [0.2, 0, 0.02],
      omur: 2.4,
      op: 0.3
    })
    return {
      g,
      tik(s, t, dt) {
        a = yaklas(a, s.kapi ? 1 : 0, dt, 3)
        k.rotation.x = a * 1.5
        r.position.z = a * 0.42
        r.visible = a > 0.01
        ic.emissiveIntensity = a * 0.7
        l.emissiveIntensity = s.on ? 2 + Math.sin(t * 3) : 0
        p(s.on && a < 0.3, dt)
      }
    }
  },
  // İndüksiyon ocak: açılan gözün halkası yanar
  ocak() {
    const g = new THREE.Group()
    kutuKoy(g, 0.76, 0.012, 0.5, MALZEME.camKoyu, [0, 0.006, 0], { r: 0.005 })
    const h = [
      [-0.19, 0.11, 0.1],
      [0.19, 0.11, 0.085],
      [-0.19, -0.11, 0.075],
      [0.19, -0.11, 0.1]
    ].map(([x, z, r]) => {
      const m = isikliMalzeme('#ff3d1c', 0)
      m.color.set('#1b1e24')
      halkaKoy(g, r, 0.003, m, [x, 0.013, z], { don: [P / 2, 0, 0], seg: 48, golge: false })
      halkaKoy(g, r * 0.6, 0.002, m, [x, 0.013, z], { don: [P / 2, 0, 0], seg: 40, golge: false })
      return m
    })
    const t = hareketliGrup(g, [-0.19, 0.013, 0.11])
    silindirKoy(t, 0.095, 0.09, 0.1, MALZEME.celik, [0, 0.05, 0], { seg: 40 })
    silindirKoy(t, 0.098, 0.098, 0.008, MALZEME.celik, [0, 0.104, 0], { seg: 40 })
    kureKoy(t, 0.014, MALZEME.pirinc, [0, 0.118, 0])
    for (const x of [-1, 1]) kutuKoy(t, 0.04, 0.01, 0.02, MALZEME.pirinc, [x * 0.11, 0.075, 0], { r: 0.004 })
    const p = parcacik(g, 30, [-0.19, 0.14, 0.11], {
      boy: 0.08,
      hiz: [0, 0.28, 0],
      yay: [0.06, 0, 0.06],
      omur: 2.2,
      op: 0.4
    })
    return {
      g,
      b: 1.2,
      tik(s, z, dt) {
        ;[s.g1, s.g2, s.g3, s.g4].forEach((v, i) => {
          h[i].emissiveIntensity = yaklas(h[i].emissiveIntensity, s.on ? (v / 9) * 3 : 0, dt)
        })
        p(s.on && s.g1 > 2, dt, s.g1 / 9)
        t.children.at(-1) && (t.position.y = 0.013 + (s.on && s.g1 > 7 ? Math.sin(z * 30) * 0.0008 : 0))
      }
    }
  },
  // Davlumbaz: altındaki ışık ve çektiği buhar
  aspirator() {
    const g = new THREE.Group()
    kalipKoy(
      g,
      new THREE.Shape(
        [
          [-0.38, 0],
          [0.38, 0],
          [0.38, 0.05],
          [0.14, 0.3],
          [-0.14, 0.3],
          [-0.38, 0.05]
        ].map(p => new THREE.Vector2(...p))
      ),
      0.44,
      MALZEME.celik,
      [0, 0, -0.22]
    )
    kutuKoy(g, 0.28, 0.95, 0.26, MALZEME.celik, [0, 0.77, -0.09])
    kutuKoy(g, 0.77, 0.015, 0.45, MALZEME.pirinc, [0, 0.012, 0])
    const m = isikliMalzeme('#fff0d8', 1)
    kutuKoy(g, 0.3, 0.006, 0.05, m, [0, 0.002, 0.12], { golge: false })
    const l = led(g, [0.3, 0.03, 0.222], 0.005, '#7fb8ff')
    const p = parcacik(g, 16, [0, -0.5, 0], { boy: 0.07, hiz: [0, 0.32, 0], yay: [0.14, 0, 0.1], omur: 1.5, op: 0.25 })
    return {
      g,
      tik(s, t, dt) {
        m.emissiveIntensity = s.lamba ? 3 : 0
        l.emissiveIntensity = s.on ? 2 : 0.1
        p(s.on, dt * (0.5 + s.hiz * 0.25))
      }
    }
  },
  // Mutfak tartısı: ağırlığı gram ya da ons olarak yazar
  tarti() {
    const g = new THREE.Group()
    kutuKoy(g, 0.2, 0.016, 0.25, MALZEME.camKoyu, [0, 0.01, 0], { r: 0.008 })
    const t = tuval(192, 64, () => 0)
    duzlemKoy(g, 0.09, 0.03, ekranMat(t), [0, 0.0185, 0.095], { don: [-P / 2, 0, 0], uv: 1, dyn: true })
    tornaKoy(
      g,
      [
        [0, 0],
        [0.04, 0],
        [0.075, 0.04],
        [0.072, 0.04],
        [0.038, 0.004],
        [0, 0.004]
      ],
      MALZEME.seramik,
      [0, 0.018, -0.03]
    )
    for (let i = 0; i < 14; i++)
      kureKoy(
        g,
        0.013,
        MALZEME.karamel,
        [
          Math.cos(i * 2.4) * 0.04 * Math.sqrt(i / 14),
          0.034 + 0.012 * (1 - i / 14),
          -0.03 + Math.sin(i * 2.4) * 0.04 * Math.sqrt(i / 14)
        ],
        { seg: 8, seg2: 6 }
      )
    let n0 = ''
    return {
      g,
      b: 2,
      tik(s) {
        const n = s.on + s.birim
        if (n !== n0) {
          n0 = n
          t.ciz((c, w, h) => {
            c.fillStyle = '#0b1320'
            c.fillRect(0, 0, w, h)
            s.on && yazi(c, s.birim === 'g' ? '186 g' : '6,6 oz', 96, 34, 40, '#e2c08e', SERIF)
          })
        }
      }
    }
  },
  // Musluk: su akar, sıcak suda ışığı kızarır ve buhar çıkar
  musluk() {
    const g = new THREE.Group()
    kutuKoy(g, 0.5, 0.004, 0.38, MALZEME.celik, [0, 0.003, 0.02])
    kutuKoy(g, 0.44, 0.003, 0.32, MALZEME.gri, [0, 0.005, 0.02])
    silindirKoy(g, 0.024, 0.028, 0.03, MALZEME.pirinc, [0, 0.015, -0.2], { seg: 24 })
    boruKoy(
      g,
      [
        [0, 0.02, -0.2],
        [0, 0.3, -0.2],
        [0, 0.4, -0.14],
        [0, 0.4, -0.04],
        [0, 0.34, 0.01],
        [0, 0.28, 0.015]
      ],
      0.012,
      MALZEME.pirinc,
      { seg: 40, s2: 14 }
    )
    const k = hareketliGrup(g, [0.03, 0.09, -0.2])
    silindirKoy(k, 0.006, 0.006, 0.07, MALZEME.pirinc, [0.035, 0, 0], { don: [0, 0, P / 2], seg: 10 })
    const l = isikliMalzeme('#5fb0ff', 0)
    halkaKoy(g, 0.015, 0.003, l, [0, 0.285, 0.015], { don: [P / 2, 0, 0], golge: false })
    const su = silindirKoy(g, 0.006, 0.008, 0.27, MALZEME.su, [0, 0.145, 0.016], { seg: 12, dyn: true, golge: false })
    const p = parcacik(g, 20, [0, 0.02, 0.016], {
      renk: '#dff4ff',
      boy: 0.025,
      hiz: [0, 0.1, 0],
      yay: [0.03, 0, 0.03],
      omur: 0.5,
      op: 0.7
    })
    const by = parcacik(g, 16, [0, 0.1, 0.016], {
      boy: 0.07,
      hiz: [0, 0.2, 0],
      yay: [0.04, 0, 0.04],
      omur: 2,
      op: 0.35
    })
    return {
      g,
      b: 1.5,
      tik(s, t, dt) {
        su.visible = s.on
        su.scale.x = su.scale.z = 1 + Math.sin(t * 30) * 0.08
        k.rotation.x = yaklas(k.rotation.x, s.on ? -0.6 : 0, dt)
        l.emissive.set(s.isi > 45 ? '#ff7a4a' : '#5fb0ff')
        l.emissiveIntensity = s.on ? 2.5 : 0
        p(s.on, dt)
        by(s.on && s.isi > 55, dt)
      }
    }
  },
  // Duman dedektörü: test sırasında ışığı yanıp söner
  duman() {
    const g = new THREE.Group()
    silindirKoy(g, 0.06, 0.068, 0.032, MALZEME.beyaz, [0, -0.016, 0], { seg: 48 })
    silindirKoy(g, 0.035, 0.04, 0.012, MALZEME.beyaz, [0, -0.037, 0], { seg: 40 })
    for (let i = 0; i < 16; i++)
      kutuKoy(
        g,
        0.003,
        0.008,
        0.014,
        MALZEME.gri,
        [Math.cos((i / 16) * 2 * P) * 0.052, -0.032, Math.sin((i / 16) * 2 * P) * 0.052],
        { don: [0, (-i / 16) * 2 * P, 0] }
      )
    const l = led(g, [0.02, -0.044, 0], 0.005)
    return {
      g,
      b: 4,
      alttan: 1,
      tik(s, t) {
        const a = sn(s._test) < 6
        l.emissive.set(a ? '#ff3b2a' : '#7fe0a8')
        l.emissiveIntensity = s.on ? (a ? 4 + 4 * Math.sin(t * 16) : 1 + Math.max(0, Math.sin(t * 1.2)) * 2) : 0
      }
    }
  },
  // Su sızıntı sensörü: test sırasında kırmızı yanıp söner
  sizinti() {
    const g = new THREE.Group()
    silindirKoy(g, 0.032, 0.036, 0.018, MALZEME.beyaz, [0, 0.009, 0], { seg: 40 })
    halkaKoy(g, 0.026, 0.002, MALZEME.pirinc, [0, 0.0185, 0], { don: [P / 2, 0, 0] })
    const l = led(g, [0, 0.02, 0], 0.005, '#5fb0ff')
    const p = parcacik(g, 24, [0, 0.03, 0], {
      renk: '#8fd0ff',
      boy: 0.03,
      hiz: [0, 0.12, 0],
      yay: [0.08, 0, 0.08],
      omur: 1,
      op: 0.8
    })
    return {
      g,
      b: 5,
      tik(s, t, dt) {
        const a = sn(s._test) < 6
        l.emissive.set(a ? '#ff3b2a' : '#5fb0ff')
        l.emissiveIntensity = s.on ? (a ? 5 + 4 * Math.sin(t * 16) : 1.5) : 0
        p(a, dt)
      }
    }
  },
  // Mutfak dolapları: kapaklar açılır, seçilen rafın içindekiler öne gelir
  mutfakdolap() {
    const g = new THREE.Group(),
      w = 1.6
    for (const y of [0, 0.7]) kutuKoy(g, w, 0.018, 0.34, MALZEME.ceviz, [0, y, 0])
    for (const x of [-0.8, 0, 0.8]) kutuKoy(g, 0.018, 0.7, 0.34, MALZEME.ceviz, [x, 0.35, 0])
    kutuKoy(g, w, 0.7, 0.012, MALZEME.ceviz, [0, 0.35, -0.165])
    const r = hareketliGrup(g, [0, 0.35, 0])
    kutuKoy(r, w - 0.04, 0.012, 0.3, MALZEME.cam, [0, 0, 0])
    const i1 = hareketliGrup(r),
      i2 = hareketliGrup(r),
      i3 = hareketliGrup(r)
    for (let i = 0; i < 8; i++) {
      const x = -0.68 + i * 0.185 + (i > 3 ? 0.06 : 0)
      tornaKoy(
        i1,
        [
          [0, 0],
          [0.03, 0],
          [0.036, 0.11],
          [0.034, 0.11],
          [0.028, 0.006]
        ],
        MALZEME.cam,
        [x, 0.006, 0],
        { seg: 20 }
      )
      for (let k = 0; k < 5; k++)
        silindirKoy(
          i2,
          0.085,
          0.06,
          0.008,
          k % 2 ? MALZEME.seramik : MALZEME.lacivert,
          [x * 0.92, 0.012 + k * 0.013, 0],
          { seg: 28 }
        )
      silindirKoy(
        i3,
        0.024,
        0.024,
        0.08,
        [MALZEME.karamel, MALZEME.kan, MALZEME.yaprak, MALZEME.beyazMat][i % 4],
        [x, 0.046, 0],
        { seg: 16 }
      )
      silindirKoy(i3, 0.025, 0.025, 0.014, MALZEME.pirinc, [x, 0.092, 0], { seg: 16 })
    }
    for (let i = 0; i < 6; i++)
      tornaKoy(
        g,
        [
          [0, 0],
          [0.03, 0],
          [0.04, 0.07],
          [0.037, 0.07],
          [0.027, 0.005]
        ],
        MALZEME.seramik,
        [-0.65 + i * 0.26, 0.01, 0],
        { seg: 20 }
      )
    const kp = [
      [-0.8, 1],
      [0, -1],
      [0, 1],
      [0.8, -1]
    ].map(([x, y]) => {
      const k = hareketliGrup(g, [x + y * 0.004, 0.35, 0.17])
      kutuKoy(k, 0.392, 0.7, 0.018, MALZEME.beyazMat, [y * 0.196, 0, 0.009], { r: 0.004 })
      kutuKoy(k, 0.01, 0.2, 0.016, MALZEME.pirinc, [y * 0.35, -0.2, 0.026], { r: 0.004 })
      return [k, y]
    })
    const l = isikliMalzeme('#ffe2b8', 0)
    kutuKoy(g, w - 0.1, 0.006, 0.01, l, [0, 0.688, 0.12], { golge: false })
    let a = 0,
      b = 0
    return {
      g,
      tik(s, t, dt) {
        a = yaklas(a, s.acik ? 1 : 0, dt, 3)
        b = yaklas(b, s.acik ? 1 : 0, dt, 1.3)
        kp.forEach(([k, y]) => {
          k.rotation.y = -y * a * 1.85
        })
        r.position.set(0, 0.35 - b * 0.34, b * 0.3)
        i1.visible = s.raf === 0
        i2.visible = s.raf === 1
        i3.visible = s.raf === 2
        l.emissiveIntensity = a * 2
      }
    }
  },
  // Tezgâhtaki meyve kâsesi: elma sayısı ayarlanır
  meyve() {
    const g = new THREE.Group(),
      e = []
    const y = Promise.all([
      model(g, 'wooden_bowl_01', [0, 0, 0], 0, 1),
      ...[
        [0.05, 0.05, 0.02],
        [-0.05, 0.05, 0.03],
        [0, 0.06, -0.06]
      ].map(p =>
        model(g, 'food_apple_01', p, p[0] * 40, 0.9).then(m => {
          m.userData.dyn = true
          e.push(m)
        })
      ),
      model(g, 'lemon', [0.02, 0.09, 0.07], 1, 0.85),
      model(g, 'food_avocado_01', [-0.08, 0.06, -0.04], 2, 0.8)
    ])
    return {
      g,
      y,
      b: 2,
      tik(s) {
        e.forEach((m, i) => {
          m.visible = i < s.elma
        })
      }
    }
  },

  // --- Yatak odaları ---
  // Akıllı yatak: başlığı kalkar, ısıtma örtünün renginden anlaşılır, altındaki ışık gece yanar
  yatak() {
    const g = new THREE.Group()
    kutuKoy(g, 1.96, 0.22, 2.12, MALZEME.ceviz, [0, 0.17, 0], { r: 0.02 })
    const bs = []
    kutuKoy(g, 2.3, 1.15, 0.1, MALZEME.kadife, [0, 0.62, -1.1], { r: 0.04, seg: 4 })
    for (let i = -4; i <= 4; i++) kutuKoy(g, 0.012, 1.05, 0.012, MALZEME.pirinc, [i * 0.25, 0.64, -1.047])
    const ay = isikliMalzeme('#ffb66a', 0)
    kutuKoy(g, 1.8, 0.01, 1.9, ay, [0, 0.055, 0], { golge: false })
    const ust = hareketliGrup(g, [0, 0.4, 0]),
      alt = grupKoy(g)
    kutuKoy(alt, 1.84, 0.24, 1.36, MALZEME.beyazMat, [0, 0.4, 0.34], { r: 0.08, seg: 4 })
    const b = hareketliGrup(g, [0, 0.4, -0.34])
    kutuKoy(b, 1.84, 0.24, 0.7, MALZEME.beyazMat, [0, 0, -0.33], { r: 0.08, seg: 4 })
    for (const x of [-0.46, 0.46]) {
      kirlent(b, 0.8, 0.54, 0.25, MALZEME.keten, [x, 0.33, -0.5], { don: [-0.42, 0, x * 0.05] })
      kirlent(b, 0.5, 0.42, 0.19, MALZEME.kadife, [x * 0.92, 0.3, -0.26], { don: [-0.5, 0, x * -0.12] })
    }
    // Nevresim, katlanmış üst kenarı ve ayak ucundaki örtü
    serili(g, { en: 1.94, y: 0.535, z0: -0.42, z1: 1.075, sark: 0.26, mat: MALZEME.nevresim })
    serili(g, { en: 1.965, y: 0.549, z0: -0.45, z1: -0.14, sark: 0.2, mat: MALZEME.keten, kir: 0.005 })
    serili(g, { en: 1.985, y: 0.551, z0: 0.42, z1: 1.02, sark: 0.24, mat: MALZEME.kadife, kir: 0.005 })
    const h = isikliMalzeme('#ff9a5c', 0),
      hh = duzlemKoy(
        g,
        1.5,
        1,
        new THREE.MeshBasicMaterial({
          color: '#ff8a4a',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          map: damlaDoku()
        }),
        [0, 0.575, 0.3],
        { don: [-P / 2, 0, 0], uv: 1, dyn: true }
      )
    let a = 0
    return {
      g,
      tik(s, t, dt) {
        a = yaklas(a, (s.bas * P) / 180, dt, 2)
        b.rotation.x = a
        ay.emissiveIntensity = yaklas(ay.emissiveIntensity, s.on && genel.gece ? 2 : 0, dt)
        hh.material.opacity = yaklas(hh.material.opacity, s.on ? s.isit * 0.1 * (1 + 0.2 * Math.sin(t * 2)) : 0, dt)
      }
    }
  },
  // Başucu abajuru
  abajur() {
    const g = new THREE.Group()
    silindirKoy(g, 0.07, 0.075, 0.02, MALZEME.mermerMat, [0, 0.01, 0], { seg: 40 })
    silindirKoy(g, 0.011, 0.011, 0.26, MALZEME.pirinc, [0, 0.15, 0], { seg: 16 })
    kureKoy(g, 0.035, MALZEME.pirinc, [0, 0.1, 0])
    const m = isikliMalzeme('#ffc48a', 1)
    m.color.set('#efe2cc')
    m.side = 2
    silindirKoy(g, 0.085, 0.14, 0.2, m, [0, 0.37, 0], { seg: 40, acik: 1, golge: false })
    for (const [r, y] of [
      [0.085, 0.47],
      [0.14, 0.27]
    ])
      halkaKoy(g, r, 0.003, MALZEME.pirinc, [0, y, 0], { don: [P / 2, 0, 0] })
    return {
      g,
      b: 1.4,
      tik(s, t, dt) {
        m.emissive.set(s.renk)
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? 0.15 + (s.bri / 100) * 1.1 : 0, dt, 6)
      }
    }
  },
  // Başucu saati: kurulu saati yazar, uyandırırken gün doğumu gibi yavaşça aydınlanır
  alarm() {
    const g = new THREE.Group(),
      m = isikliMalzeme('#ffb070', 0)
    m.color.set('#e9dcc6')
    silindirKoy(g, 0.085, 0.085, 0.05, MALZEME.beyaz, [0, 0.09, 0], { don: [P / 2, 0, 0], seg: 56 })
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.078, 56), m)
    d.position.set(0, 0.09, 0.0255)
    g.add(d)
    kutuKoy(g, 0.09, 0.014, 0.06, MALZEME.pirinc, [0, 0.007, 0], { r: 0.006 })
    const t = tuval(256, 96, () => 0),
      e = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })
    duzlemKoy(g, 0.1, 0.0375, e, [0, 0.085, 0.0262], { uv: 1, dyn: true })
    let n0 = '',
      k = 0
    return {
      g,
      b: 2.2,
      tik(s, z, dt) {
        k = s.on ? Math.min(1, k + dt / 5) : Math.max(0, k - dt)
        m.emissive.setHSL(0.03 + k * 0.09, 1, 0.35 + k * 0.3)
        m.emissiveIntensity = k * 2
        const n = s.saat
        if (n !== n0) {
          n0 = n
          t.ciz((c, w, h) => {
            c.clearRect(0, 0, w, h)
            yazi(c, n, 128, 50, 80, '#1a2c47', SERIF)
          })
        }
      }
    }
  },
  // Işıklı makyaj aynası
  makyaj() {
    const g = new THREE.Group()
    kutuKoy(g, 1.15, 0.035, 0.46, MALZEME.mermerMat, [0, 0.76, 0], { r: 0.01 })
    kutuKoy(g, 1.1, 0.13, 0.42, MALZEME.ceviz, [0, 0.67, 0], { r: 0.01 })
    for (const x of [-0.28, 0.28]) kureKoy(g, 0.012, MALZEME.pirinc, [x, 0.67, 0.222])
    for (const x of [-0.5, 0.5])
      for (const z of [-0.17, 0.17]) silindirKoy(g, 0.016, 0.01, 0.6, MALZEME.pirinc, [x, 0.3, z], { seg: 14 })
    const m = isikliMalzeme('#fff', 1),
      h = halkaKoy(g, 0.29, 0.012, m, [0, 1.15, -0.14], { seg: 72, golge: false })
    halkaKoy(g, 0.305, 0.008, MALZEME.pirinc, [0, 1.15, -0.145], { seg: 72 })
    const a = new THREE.Mesh(
      new THREE.CircleGeometry(0.285, 64),
      ozelMalzeme('#dfe8ee', 0.02, 1, { envMapIntensity: 1.6 })
    )
    a.position.set(0, 1.15, -0.14)
    g.add(a)
    silindirKoy(g, 0.012, 0.012, 0.1, MALZEME.pirinc, [0, 0.82, -0.15], { seg: 12 })
    for (const [x, z, r, y] of [
      [-0.4, 0.02, 0.02, 0.09],
      [-0.33, 0.07, 0.017, 0.06],
      [0.38, 0.02, 0.025, 0.05]
    ]) {
      silindirKoy(g, r, r, y, MALZEME.cam, [x, 0.78 + y / 2, z], { seg: 20 })
      silindirKoy(g, r * 0.6, r * 0.6, 0.025, MALZEME.pirinc, [x, 0.79 + y, z], { seg: 16 })
    }
    silindirKoy(g, 0.18, 0.17, 0.1, MALZEME.bukle, [0, 0.42, 0.5], { seg: 40 })
    silindirKoy(g, 0.15, 0.12, 0.37, MALZEME.pirinc, [0, 0.185, 0.5], { seg: 32, acik: 1 })
    return {
      g,
      tik(s, t, dt) {
        m.emissive.set({ gun: '#f4f8ff', aksam: '#ffc48a', ofis: '#fff3df' }[s.isi])
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? (s.bri / 100) * 3 : 0, dt)
      }
    }
  },
  // Çelik kasa: kilit açılınca kol döner, kapak açılır
  kasa() {
    const g = new THREE.Group()
    kutuKoy(g, 0.42, 0.32, 0.36, MALZEME.siyah, [0, 0.16, 0], { r: 0.012 })
    kutuKoy(g, 0.36, 0.26, 0.01, MALZEME.kadife, [0, 0.16, 0.178])
    const ic = hareketliGrup(g, [0, 0, 0.12])
    for (let i = 0; i < 4; i++)
      kutuKoy(ic, 0.09, 0.025, 0.045, MALZEME.pirinc, [-0.06 + (i % 2) * 0.11, 0.06 + (i >> 1) * 0.028, 0.05], {
        r: 0.005
      })
    const k = hareketliGrup(g, [-0.19, 0.16, 0.185])
    kutuKoy(k, 0.38, 0.29, 0.04, MALZEME.gri, [0.19, 0, 0.0], { r: 0.01 })
    silindirKoy(k, 0.04, 0.044, 0.03, MALZEME.pirinc, [0.24, -0.03, 0.03], { don: [P / 2, 0, 0], seg: 36 })
    const d = hareketliGrup(k, [0.24, -0.03, 0.05])
    for (let i = 0; i < 3; i++)
      silindirKoy(d, 0.005, 0.005, 0.12, MALZEME.pirinc, [0, 0, 0], { don: [0, 0, (i * P) / 3], seg: 8 })
    const l = led(k, [0.08, 0.06, 0.022], 0.007)
    const t = []
    for (let i = 0; i < 9; i++)
      kutuKoy(k, 0.016, 0.016, 0.006, MALZEME.siyah, [0.06 + (i % 3) * 0.022, 0.02 - ((i / 3) | 0) * 0.022, 0.022], {
        r: 0.003
      })
    let a = 0
    return {
      g,
      b: 1.6,
      tik(s, z, dt) {
        a = yaklas(a, s.kilitli ? 0 : 1, dt, 2.5)
        k.rotation.y = -a * 1.8
        d.rotation.z = a * 4
        ic.visible = a > 0.01
        l.emissive.set(s.kilitli ? '#ff5a3a' : '#7fe0a8')
        l.emissiveIntensity = 2.5
      }
    }
  },
  // Gardırop: kapaklar açılır, seçilen kıyafet öne gelir, kirliler sepete gider
  dolap(c, detay) {
    const g = new THREE.Group(),
      w = 2.7,
      h = 2.5,
      d = 0.62
    kutuKoy(g, w, h, 0.02, MALZEME.ceviz, [0, h / 2, -d / 2])
    for (const x of [-w / 2, w / 2]) kutuKoy(g, 0.03, h, d, MALZEME.ceviz, [x, h / 2, 0])
    for (const y of [0.04, 0.34, 2.1, h]) kutuKoy(g, w, 0.03, d, MALZEME.ceviz, [0, y, 0])
    silindirKoy(g, 0.014, 0.014, w - 0.06, MALZEME.pirinc, [0, 1.98, 0], { don: [0, 0, P / 2], seg: 14 })
    const l = isikliMalzeme('#ffe0b4', 0)
    kutuKoy(g, w - 0.1, 0.012, 0.02, l, [0, 2.075, 0.2], { golge: false })
    for (let i = 0; i < 3; i++)
      kutuKoy(g, 0.34, 0.18, 0.26, i % 2 ? MALZEME.keten : MALZEME.deri, [-0.9 + i * 0.9, 2.22, 0], { r: 0.02 })
    for (let i = 0; i < 5; i++) {
      kutuKoy(
        g,
        0.1,
        0.05,
        0.25,
        [MALZEME.siyah, MALZEME.karamel, MALZEME.beyaz, MALZEME.lacivert, MALZEME.deri][i],
        [-1.1 + i * 0.5, 0.38, 0.05],
        {
          r: 0.02
        }
      )
      kutuKoy(
        g,
        0.1,
        0.05,
        0.25,
        [MALZEME.siyah, MALZEME.karamel, MALZEME.beyaz, MALZEME.lacivert, MALZEME.deri][i],
        [-0.98 + i * 0.5, 0.38, 0.05],
        {
          r: 0.02
        }
      )
    }
    // Kıyafetler: askı + kalıptan kesilmiş kumaş
    const kalip = {
      ceket: [0.23, 0.72, 0.3, 1],
      gomlek: [0.21, 0.74, 0.28, 1],
      kaban: [0.25, 1.08, 0.3, 1],
      tisort: [0.21, 0.66, 0.16, 0],
      elbise: [0.18, 1.15, 0.06, 2],
      kazak: [0.22, 0.64, 0.3, 0],
      pantolon: [0.16, 0.95, 0, 3]
    }
    const ask = KIYAFET.map(([, renk, tip], i) => {
      const a = hareketliGrup(g, [-1.16 + i * 0.29, 1.98, 0]),
        [W, H2, kol, ek] = kalip[tip],
        m = ozelMalzeme(renk, 0.88, 0, { side: 2 })
      halkaKoy(a, 0.022, 0.0028, MALZEME.krom, [0, 0.012, 0], { seg: 20, yay: P * 1.5, don: [0, 0, -0.6] })
      boruKoy(
        a,
        [
          [0, -0.01, 0],
          [0, -0.035, 0],
          [-0.19, -0.1, 0],
          [0.19, -0.1, 0],
          [0, -0.035, 0]
        ],
        0.005,
        MALZEME.ceviz,
        { seg: 30, s2: 6 }
      )
      const s = new THREE.Shape()
      if (ek === 3) {
        s.moveTo(-0.15, -0.1)
        s.lineTo(0.15, -0.1)
        s.lineTo(0.17, -H2)
        s.lineTo(0.03, -H2)
        s.lineTo(0, -0.42)
        s.lineTo(-0.03, -H2)
        s.lineTo(-0.17, -H2)
      } else {
        s.moveTo(-0.07, -0.035)
        s.quadraticCurveTo(0, -0.1, 0.07, -0.035)
        s.lineTo(W, -0.1)
        if (kol) {
          s.lineTo(W + 0.07, -0.1 - kol * 1.25)
          s.lineTo(W - 0.02, -0.14 - kol * 1.3)
          s.lineTo(W - 0.035, -0.24)
        }
        s.quadraticCurveTo(W - (ek === 2 ? 0.08 : 0.04), -0.42, W + (ek === 2 ? 0.12 : 0.0), -H2)
        s.quadraticCurveTo(0, -H2 - 0.03, -W - (ek === 2 ? 0.12 : 0.0), -H2)
        s.quadraticCurveTo(-W + (ek === 2 ? 0.08 : 0.04), -0.42, -W + 0.035, -0.24)
        if (kol) {
          s.lineTo(-W + 0.02, -0.14 - kol * 1.3)
          s.lineTo(-W - 0.07, -0.1 - kol * 1.25)
        }
        s.lineTo(-W, -0.1)
      }
      s.closePath()
      const k = hareketliGrup(a),
        q = kalipKoy(k, s, 0.05, m, [0, 0, -0.025], { pah: 0.016, cs: 10 })
      q.geometry.computeVertexNormals()
      if (ek === 1) {
        kutuKoy(k, 0.005, H2 - 0.16, 0.004, MALZEME.siyah, [0, -0.09 - H2 / 2, 0.043])
        for (let j = 0; j < 4; j++)
          silindirKoy(
            k,
            0.008,
            0.008,
            0.005,
            tip === 'gomlek' ? MALZEME.beyaz : MALZEME.pirinc,
            [0.018, -0.22 - j * 0.13, 0.044],
            {
              don: [P / 2, 0, 0],
              seg: 12
            }
          )
        for (const x of [-1, 1]) kutuKoy(k, 0.055, 0.13, 0.006, m, [x * 0.05, -0.13, 0.045], { don: [0, 0, x * 0.5] })
      }
      a.rotation.y = P / 2
      a.userData = { dyn: true, kiyafet: i }
      return { a, k, f: 0, ka: 0, m }
    })
    const kp = detay ? [] : null,
      yap = [
        [-w / 2, 1],
        [0, -1],
        [0, 1],
        [w / 2, -1]
      ].map(([x, y]) => {
        const k = hareketliGrup(g, [x + y * 0.004, h / 2, d / 2])
        kutuKoy(k, w / 4 - 0.008, h - 0.02, 0.025, MALZEME.lacivert, [(y * w) / 8, 0, 0.012], { r: 0.004 })
        for (const [iw, ih, iy] of [
          [w / 4 - 0.14, 1.5, 0.38],
          [w / 4 - 0.14, 0.7, -0.82]
        ]) {
          for (const s of [-1, 1]) {
            kutuKoy(k, iw, 0.01, 0.008, MALZEME.pirinc, [(y * w) / 8, iy + (s * ih) / 2, 0.027])
            kutuKoy(k, 0.01, ih, 0.008, MALZEME.pirinc, [(y * w) / 8 + (s * iw) / 2, iy, 0.027])
          }
        }
        silindirKoy(k, 0.009, 0.009, 0.3, MALZEME.pirinc, [y * (w / 4 - 0.045), 0, 0.05], { seg: 12 })
        return [k, y]
      })
    let a = 0
    const cikar = {} // animasyonlu çıkış bilgisi
    return {
      g,
      askilar: ask,
      tik(s, t, dt) {
        a = yaklas(a, s.acik ? 1 : 0, dt, 2.6)
        yap.forEach(([k, y]) => {
          k.rotation.y = -y * a * 1.95
        })
        l.emissiveIntensity = a * 2.2
        ask.forEach((o, i) => {
          const sec = s.acik && s.secili === i,
            kir = s.kirli.includes(i) || !!s.yikanan?.includes(i)
          o.f = yaklas(o.f, sec ? 1 : 0, dt, 3.2)
          if (kir && !o.kir) o.ka = 0
          o.kir = kir
          o.ka = kir ? Math.min(1, o.ka + dt / 1.5) : Math.max(0, o.ka - dt / 0.8)
          const x0 = -1.16 + i * 0.29,
            e = yumusak(o.f)
          o.a.position.set(x0 * (1 - e * 0.75), 1.98 - e * 0.12, e * 1.0)
          o.a.rotation.y = (P / 2) * (1 - e) + (sec ? Math.sin(t * 0.9) * 0.22 : Math.sin(t * 0.8 + i) * 0.02 * a)
          o.a.scale.setScalar(1 + e * 0.12)
          const z = o.ka
          o.k.visible = z < 0.98
          o.k.position.set(
            Math.sin(z * P) * 0.25 + z * 1.3 * (detay ? 1 : 0),
            Math.sin(z * P) * 0.35 - z * z * 1.7,
            Math.sin(z * P) * 0.5
          )
          o.k.rotation.set(z * 2.2, z * 3.1, z * 1.2)
          o.k.scale.setScalar(1 - z * 0.62)
        })
      }
    }
  },
  // Kirli sepeti: gardıroptan atılan kıyafetler içinde birikir
  sepet(c, d) {
    const g = new THREE.Group()
    for (let i = 0; i < 13; i++)
      halkaKoy(g, 0.19 + i * 0.004, 0.0135, ozelMalzeme('#b58f5c', 0.85), [0, 0.03 + i * 0.04, 0], {
        don: [P / 2, 0, 0],
        seg: 36,
        s2: 7
      })
    silindirKoy(g, 0.19, 0.18, 0.02, MALZEME.ceviz, [0, 0.01, 0], { seg: 36 })
    silindirKoy(g, 0.2, 0.18, 0.5, MALZEME.beyazMat, [0, 0.27, 0], { seg: 36, acik: 1 }).material = ozelMalzeme(
      '#d9c7ab',
      0.95,
      0,
      {
        side: 2
      }
    )
    halkaKoy(g, 0.245, 0.018, MALZEME.pirinc, [0, 0.54, 0], { don: [P / 2, 0, 0], seg: 48 })
    const y = KIYAFET.map(([, r], i) => {
      const q = hareketliGrup(g, [Math.cos(i * 2.4) * 0.07, 0.1, Math.sin(i * 2.4) * 0.07]),
        m = kureKoy(q, 0.12, ozelMalzeme(r, 0.95), [0, 0, 0], { seg: 18, seg2: 12 }),
        p = m.geometry.attributes.position
      for (let j = 0; j < p.count; j++) {
        const n = 1 + 0.22 * Math.sin(p.getX(j) * 50 + i) * Math.cos(p.getZ(j) * 43) + 0.1 * Math.sin(p.getY(j) * 60)
        p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.55, p.getZ(j) * n)
      }
      m.geometry.computeVertexNormals()
      q.scale.setScalar(0.001)
      return q
    })
    return {
      g,
      b: 1.1,
      tik(s, t, dt, hep) {
        const k = hep?.dolap?.kirli || []
        y.forEach((q, i) => {
          const n = k.indexOf(i),
            v = n >= 0
          q.scale.setScalar(Math.max(0.001, yaklas(q.scale.x, v ? 1 : 0, dt, v ? 2.2 : 6)))
          if (v) q.position.y = yaklas(q.position.y, 0.12 + n * 0.085, dt)
        })
      }
    }
  },

  // --- Çocuk ---
  // Çocuk odası kamerası: başını çevirir, ninni çalarken notalar yükselir
  bebekkamera() {
    const g = new THREE.Group()
    kutuKoy(g, 0.36, 0.02, 0.2, MALZEME.beyaz, [0, -0.07, 0.08], { r: 0.006 })
    silindirKoy(g, 0.04, 0.048, 0.02, MALZEME.beyaz, [0, -0.05, 0.08], { seg: 32 })
    const k = hareketliGrup(g, [0, 0, 0.08])
    kureKoy(k, 0.05, MALZEME.beyaz, [0, 0, 0], { seg: 32, seg2: 24 })
    silindirKoy(k, 0.03, 0.03, 0.02, MALZEME.siyah, [0, 0, 0.04], { don: [P / 2, 0, 0], seg: 32 })
    kureKoy(k, 0.014, MALZEME.camKoyu, [0, 0, 0.05])
    for (const x of [-1, 1]) kureKoy(k, 0.018, MALZEME.karamel, [x * 0.035, 0.042, 0])
    const l = led(k, [0, -0.026, 0.046], 0.004, '#7fe0a8')
    const n = parcacik(g, 8, [0, 0.06, 0.08], {
      renk: '#e2c08e',
      boy: 0.03,
      hiz: [0.03, 0.12, 0],
      yay: [0.05, 0, 0.02],
      omur: 2.5,
      op: 0.8
    })
    return {
      g,
      b: 2.4,
      tik(s, t, dt) {
        k.rotation.y = yaklas(k.rotation.y, s.on ? (s.yon * P) / 180 + Math.sin(t * 0.4) * 0.15 : 0, dt)
        l.emissiveIntensity = s.on ? 2.4 : 0
        n(s.ninni, dt)
      }
    }
  },
  // Ay biçimli gece lambası: çevresindeki yıldızlar masal açıkken hızlanır
  gecelamba() {
    const g = new THREE.Group(),
      m = isikliMalzeme('#ffb46b', 1)
    m.color.set('#f3e6d0')
    const ay = new THREE.Shape()
    ay.absarc(0, 0, 0.12, 0.6, 5.68, false)
    ay.absarc(0.075, 0, 0.088, 5.2, 1.08, true)
    const q = kalipKoy(g, ay, 0.045, m, [-0.01, 0.17, -0.022], { pah: 0.012, cs: 30, golge: false })
    silindirKoy(g, 0.075, 0.08, 0.03, MALZEME.ceviz, [0, 0.015, 0], { seg: 40 })
    silindirKoy(g, 0.006, 0.006, 0.05, MALZEME.pirinc, [0, 0.05, 0], { seg: 10 })
    const y = []
    const sm = isikliMalzeme('#ffe6b0', 1)
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Shape()
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 0.009 : 0.02,
          a = (k / 10) * 2 * P
        s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
      }
      const d = hareketliGrup(g, [0, 0, 0])
      kalipKoy(d, s, 0.006, sm, [0, 0, 0], { golge: false })
      y.push(d)
    }
    const p = parcacik(g, 22, [0, 0.2, 0], {
      renk: '#ffe0a8',
      boy: 0.025,
      hiz: [0, 0.2, 0],
      yay: [0.25, 0.1, 0.25],
      omur: 4,
      op: 0.9,
      ek: true
    })
    return {
      g,
      b: 1.6,
      tik(s, t, dt) {
        m.emissive.set(s.renk)
        m.emissiveIntensity = yaklas(m.emissiveIntensity, s.on ? 0.3 + (s.bri / 100) * 1.4 : 0, dt)
        sm.emissiveIntensity = s.on ? 1.6 : 0
        y.forEach((d, i) => {
          const a = t * (s.masal ? 0.8 : 0.15) + (i / 5) * 2 * P,
            r = s.masal ? 0.2 : 0.13
          d.position.set(Math.cos(a) * r, 0.2 + Math.sin(a * 2) * 0.04, Math.sin(a) * r * 0.6 + 0.03)
          d.rotation.y = a
        })
        p(s.on && s.masal, dt)
      }
    }
  },
  // Hava sensörü: ekranında sıcaklık ve nem yazar
  sensor() {
    const g = new THREE.Group()
    kutuKoy(g, 0.075, 0.075, 0.016, MALZEME.beyaz, [0, 0, 0.008], { r: 0.016, seg: 4 })
    const t = tuval(200, 200, () => 0)
    duzlemKoy(g, 0.062, 0.062, ekranMat(t), [0, 0, 0.0165], { uv: 1, dyn: true })
    let n0 = ''
    return {
      g,
      b: 5,
      tik(s) {
        const n = '' + s.on
        if (n === n0) return
        n0 = n
        t.ciz((c, w) => {
          c.fillStyle = '#f1ece1'
          c.fillRect(0, 0, w, w)
          yazi(c, '22,4°', 100, 80, 58, '#1a2c47', SERIF)
          yazi(c, '%48', 100, 146, 34, '#8a5f35')
        })
      }
    }
  },
  // Oyuncaklar: toplanınca tek tek havalanıp kutuya girer
  oyuncak(c, detay) {
    const g = new THREE.Group()
    for (const [w, h, d, x, y, z] of [
      [0.8, 0.03, 0.48, 0, 0.03, 0],
      [0.8, 0.4, 0.025, 0, 0.22, -0.23],
      [0.8, 0.4, 0.025, 0, 0.22, 0.23],
      [0.025, 0.4, 0.48, -0.39, 0.22, 0],
      [0.025, 0.4, 0.48, 0.39, 0.22, 0]
    ])
      kutuKoy(g, w, h, d, MALZEME.ceviz, [x, y, z], { r: 0.006 })
    const k = hareketliGrup(g, [0, 0.43, -0.24])
    kutuKoy(k, 0.82, 0.03, 0.5, MALZEME.lacivert, [0, 0.015, 0.25], { r: 0.012 })
    const yl = isikliMalzeme('#e2c08e', 1)
    kureKoy(g, 0.012, yl, [0, 0.3, 0.25], { golge: false })
    const r = [
        MALZEME.kan,
        ozelMalzeme('#e0b04a', 0.4),
        MALZEME.lacivert,
        ozelMalzeme('#6f9a86', 0.4),
        MALZEME.karamel
      ],
      o = []
    const ek = (x, z, f) => {
      const d = hareketliGrup(g)
      f(d)
      o.push({ d, x, z, f: Math.random() })
    }
    const e = detay ? 0.42 : 1
    for (let i = 0; i < 6; i++)
      ek((-1.9 + i * 0.36 + (i % 2) * 0.2) * e, (0.75 - (i % 3) * 0.5) * e + 0.25, d => {
        const t = tuval(64, 64, c => {
          c.fillStyle = '#' + r[i % 5].color.getHexString()
          c.fillRect(0, 0, 64, 64)
          yazi(c, 'ÖZDEMİ'[i], 32, 36, 40, '#fff', SERIF)
        })
        kutuKoy(d, 0.1, 0.1, 0.1, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), [0, 0.05, 0], {
          r: 0.01,
          uv: 1
        })
      })
    ek(-1.5 * e, -0.9 * e + 0.1, d => kureKoy(d, 0.12, r[0], [0, 0.12, 0], { seg: 28, seg2: 20 }))
    ek(0.7 * e, 0.95 * e + 0.1, d => {
      kutuKoy(d, 0.24, 0.07, 0.11, r[2], [0, 0.06, 0], { r: 0.02 })
      kutuKoy(d, 0.12, 0.06, 0.1, r[1], [-0.01, 0.115, 0], { r: 0.02 })
      for (const x of [-0.07, 0.07])
        for (const z of [-0.055, 0.055])
          silindirKoy(d, 0.03, 0.03, 0.02, MALZEME.siyah, [x, 0.03, z], { don: [P / 2, 0, 0], seg: 18 })
    })
    ek(-1 * e, 1.05 * e + 0.1, d => {
      for (let i = 0; i < 4; i++)
        halkaKoy(d, 0.075 - i * 0.014, 0.018, r[i], [0, 0.02 + i * 0.034, 0], { don: [P / 2, 0, 0], seg: 28 })
      silindirKoy(d, 0.012, 0.014, 0.16, MALZEME.ceviz, [0, 0.08, 0])
    })
    const y = Promise.all([
      new Promise(q => ek(-0.3 * e, -1 * e + 0.1, d => model(d, 'carved_wooden_elephant', [0, 0, 0], 1, 1.8).then(q))),
      new Promise(q => ek(-2.3 * e, 0.1, d => model(d, 'rubber_duck_toy', [0, 0, 0], 2, 0.5).then(q)))
    ])
    let a = -1
    return {
      g,
      y,
      tik(s, t, dt) {
        if (a < 0) a = +s.toplu
        a = s.toplu ? Math.min(1, a + dt / 3) : Math.max(0, a - dt / 2)
        const n = o.length
        let uc = 0
        o.forEach((q, i) => {
          const p = yumusak(((a * (1 + 0.7) - (i / n) * 0.7) / 1) * 1.6),
            h = Math.sin(p * P)
          uc = Math.max(uc, h)
          q.d.position.set(
            q.x * (1 - p) + (q.f - 0.5) * 0.5 * p,
            h * 0.75 + p * 0.12,
            q.z * (1 - p) + (((q.f * 3) % 1) - 0.5) * 0.24 * p
          )
          q.d.rotation.set(p * 5 * q.f, q.f * 6 + p * 4, h * 2)
          q.d.scale.setScalar(1 - 0.25 * p)
        })
        k.rotation.x = yaklas(k.rotation.x, (a > 0.02 && a < 0.93) || a === 0 ? -1.75 : 0, dt, 4)
        yl.emissiveIntensity = s.toplu ? 3 : 0.6
      }
    }
  },
  // Çocuk tableti: ekranda ders, çizim ya da oyun açılır
  tablet() {
    const g = new THREE.Group()
    kutuKoy(g, 0.9, 0.025, 0.5, MALZEME.ceviz, [0, 0.56, 0], { r: 0.01 })
    for (const x of [-0.4, 0.4])
      for (const z of [-0.2, 0.2]) silindirKoy(g, 0.02, 0.014, 0.55, MALZEME.beyaz, [x, 0.275, z], { seg: 14 })
    kutuKoy(g, 0.12, 0.05, 0.09, MALZEME.beyaz, [0, 0.595, -0.08], { r: 0.02 })
    const k = hareketliGrup(g, [0, 0.71, -0.07], 0)
    k.rotation.x = -0.3
    kutuKoy(k, 0.28, 0.2, 0.01, MALZEME.siyah, [0, 0, 0], { r: 0.005 })
    const t = tuval(560, 400, () => 0),
      m = ekranMat(t)
    duzlemKoy(k, 0.264, 0.185, m, [0, 0, 0.0056], { uv: 1, dyn: true })
    for (let i = 0; i < 5; i++)
      silindirKoy(
        g,
        0.005,
        0.005,
        0.12,
        [MALZEME.kan, MALZEME.lacivert, MALZEME.yaprak, MALZEME.karamel, MALZEME.pirinc][i],
        [-0.33 + i * 0.014, 0.64, 0.03 + (i % 2) * 0.016],
        { seg: 8, don: [0.08 * (i - 2), 0, 0.08 * (i - 2)] }
      )
    silindirKoy(g, 0.035, 0.03, 0.08, MALZEME.seramik, [-0.3, 0.61, 0.035], { seg: 24 })
    silindirKoy(g, 0.15, 0.15, 0.04, MALZEME.lacivert, [0, 0.33, 0.45], { seg: 32 })
    silindirKoy(g, 0.02, 0.02, 0.3, MALZEME.beyaz, [0, 0.16, 0.45])
    silindirKoy(g, 0.13, 0.13, 0.02, MALZEME.beyaz, [0, 0.01, 0.45], { seg: 32 })
    let n0 = ''
    return {
      g,
      tik(s) {
        const n = s.on + s.icerik + s.sure + T(['a', 'b'])
        if (n === n0) return
        n0 = n
        m.color.setScalar(s.on ? 1 : 0.02)
        t.ciz((c, w, h) => {
          c.fillStyle = { ders: '#f1e6d2', cizim: '#fdfaf3', oyun: '#1a2c47' }[s.icerik]
          c.fillRect(0, 0, w, h)
          if (s.icerik === 'ders') {
            yazi(c, '7 × 8 = 56', w / 2, 170, 92, '#1a2c47', SERIF)
            yazi(c, T(['Harika!', 'Great!']), w / 2, 270, 44, '#8a5f35')
          } else if (s.icerik === 'cizim') {
            c.lineWidth = 12
            c.lineCap = 'round'
            ;[
              ['#b5472f', 120],
              ['#c2965a', 95],
              ['#1a2c47', 70]
            ].forEach(([r, q]) => {
              c.strokeStyle = r
              c.beginPath()
              c.arc(280, 270, q, P, 0)
              c.stroke()
            })
          } else
            for (let i = 0; i < 12; i++) {
              c.fillStyle = ['#e2c08e', '#b5472f', '#6f9a86'][i % 3]
              c.beginPath()
              c.arc(90 + (i % 4) * 126, 100 + ((i / 4) | 0) * 100, 36, 0, 7)
              c.fill()
            }
          yazi(c, s.sure + T([' dk kaldı', ' min left']), w / 2, 368, 26, s.icerik === 'oyun' ? '#f3ead9' : '#6b5a44')
        })
      }
    }
  },

  // --- Çalışma ---
  // Yüksekliği ayarlanan çalışma masası. Üstündekiler de onunla kalkar
  masa() {
    const g = new THREE.Group(),
      u = hareketliGrup(g, [0, 0.74, 0])
    kutuKoy(u, 1.9, 0.035, 0.8, MALZEME.ceviz, [0, -0.018, 0], { r: 0.008 })
    kutuKoy(u, 0.8, 0.004, 0.36, MALZEME.deri, [0, 0.002, 0.18], { r: 0.002 })
    kutuKoy(u, 0.14, 0.02, 0.04, MALZEME.siyah, [0.75, -0.045, 0.37], { r: 0.006 })
    const l = led(u, [0.75, -0.045, 0.392], 0.005, '#e2c08e')
    for (const x of [-0.75, 0.75]) {
      kutuKoy(g, 0.07, 0.03, 0.7, MALZEME.siyah, [x, 0.015, 0], { r: 0.01 })
      kutuKoy(g, 0.07, 0.42, 0.1, MALZEME.siyah, [x, 0.22, 0])
    }
    const b = [-0.75, 0.75].map(x => kutuKoy(g, 0.05, 0.5, 0.08, MALZEME.celik, [x, 0.45, 0], { dyn: true }))
    kutuKoy(g, 1.4, 0.05, 0.05, MALZEME.siyah, [0, 0.4, 0])
    return {
      g,
      ust: u,
      tik(s, t, dt) {
        const h = yaklas(u.position.y, s.boy / 100, dt, 1.4)
        u.position.y = h
        b.forEach(q => {
          q.position.y = h - 0.29
        })
        l.emissiveIntensity = Math.abs(h - s.boy / 100) > 0.004 ? 4 : 1
      }
    }
  },
  // Çalışma lambası: okuma, odak ve gece ayarına göre parlar
  masalamba() {
    const g = new THREE.Group(),
      m = isikliMalzeme('#fff1dc', 1)
    silindirKoy(g, 0.08, 0.085, 0.018, MALZEME.pirincKoyu, [0, 0.009, 0], { seg: 40 })
    silindirKoy(g, 0.009, 0.009, 0.4, MALZEME.pirinc, [0, 0.2, 0], { seg: 14 })
    kureKoy(g, 0.016, MALZEME.pirinc, [0, 0.4, 0])
    const k = hareketliGrup(g, [0, 0.4, 0])
    silindirKoy(k, 0.007, 0.007, 0.34, MALZEME.pirinc, [0, 0.03, 0.16], { don: [P / 2 - 0.18, 0, 0], seg: 12 })
    tornaKoy(
      k,
      [
        [0, 0.05],
        [0.03, 0.05],
        [0.045, 0.03],
        [0.085, -0.03],
        [0.08, -0.03],
        [0.04, 0.026]
      ],
      MALZEME.lacivert,
      [0, 0.05, 0.33]
    )
    silindirKoy(k, 0.07, 0.07, 0.006, m, [0, 0.026, 0.33], { seg: 32, golge: false })
    const kn = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.42, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#ffe6bf',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: 2,
        blending: THREE.AdditiveBlending
      })
    )
    kn.position.set(0, -0.19, 0.33)
    kn.userData.dyn = true
    k.add(kn)
    return {
      g,
      b: 1.4,
      tik(s, t, dt) {
        m.emissive.set(s.renk)
        const q = s.on ? (s.bri / 100) * { odak: 1, okuma: 0.8, gece: 0.35 }[s.mod] : 0
        m.emissiveIntensity = yaklas(m.emissiveIntensity, q * 4, dt)
        kn.material.opacity = yaklas(kn.material.opacity, q * 0.09, dt)
        k.rotation.x = yaklas(k.rotation.x, s.mod === 'okuma' ? 0.16 : 0, dt)
      }
    }
  },
  // Bilgisayar: seçilen pencere ekrana çizilir
  pc() {
    const g = new THREE.Group()
    kutuKoy(g, 0.82, 0.36, 0.022, MALZEME.siyah, [0, 0.34, -0.12], { r: 0.008 })
    const t = tuval(1024, 448, () => 0),
      m = ekranMat(t)
    duzlemKoy(g, 0.8, 0.34, m, [0, 0.34, -0.108], { uv: 1, dyn: true })
    kutuKoy(g, 0.05, 0.2, 0.03, MALZEME.celik, [0, 0.12, -0.15])
    kutuKoy(g, 0.24, 0.012, 0.18, MALZEME.celik, [0, 0.006, -0.14], { r: 0.005 })
    kutuKoy(g, 0.42, 0.014, 0.13, MALZEME.beyaz, [0, 0.008, 0.13], { r: 0.005 })
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 14; j++)
        kutuKoy(g, 0.024, 0.005, 0.022, MALZEME.gri, [-0.185 + j * 0.0285, 0.017, 0.087 + i * 0.028], { golge: false })
    kutuKoy(g, 0.06, 0.022, 0.1, MALZEME.beyaz, [0.3, 0.012, 0.14], { r: 0.01, seg: 4 })
    let n0 = -1,
      y = ''
    return {
      g,
      b: 1.1,
      tik(s, z, dt) {
        m.color.setScalar(yaklas(m.color.r, s.on ? 1 : 0.015, dt))
        const n = s.on + s.ekran + s.odak,
          k = s.ekran === 'kod'
        if (n === y && !(k && s.on && z - n0 > 0.4)) return
        y = n
        n0 = z
        t.ciz((c, w, h) => {
          c.fillStyle = '#0e1a2b'
          c.fillRect(0, 0, w, h)
          if (k) {
            const r = rasgele(9 + Math.floor(z / 14))
            for (let i = 0; i < 15; i++) {
              let x = 70 + Math.floor(r() * 4) * 34
              yazi(c, String(i + 1), 40, 28 + i * 28, 16, '#46587a')
              const a = 2 + Math.floor(r() * 4)
              for (let j = 0; j < a; j++) {
                const b = 40 + r() * 120
                c.fillStyle = ['#e2c08e', '#7fb8d8', '#b5c9a0', '#d98d62', '#8fa0bb'][Math.floor(r() * 5)]
                if (i < 5 + ((z * 1.5) % 10)) c.fillRect(x, 22 + i * 28, b, 11)
                x += b + 12
              }
            }
            c.fillStyle = '#14233a'
            c.fillRect(700, 0, 324, h)
            c.strokeStyle = '#c2965a'
            c.lineWidth = 5
            for (const q of [100, 70, 40]) {
              c.beginPath()
              c.arc(862, 250, q, P, 0)
              c.lineTo(862 + q, 330)
              c.moveTo(862 - q, 250)
              c.lineTo(862 - q, 330)
              c.stroke()
            }
          } else if (s.ekran === 'tasarim') {
            c.fillStyle = '#f3ead9'
            c.fillRect(120, 40, 560, 368)
            c.fillStyle = '#1a2c47'
            c.fillRect(120, 40, 560, 190)
            yazi(c, 'Akıllı Ev', 400, 140, 70, '#e2c08e', SERIF)
            for (let i = 0; i < 3; i++) {
              c.fillStyle = ['#c2965a', '#8a5a3a', '#d9c3a0'][i]
              c.fillRect(150 + i * 180, 260, 150, 120)
            }
            c.fillStyle = '#1a2c47'
            c.fillRect(760, 40, 220, 368)
            for (let i = 0; i < 8; i++) {
              c.fillStyle = '#3b5272'
              c.fillRect(780, 60 + i * 42, 180, 26)
            }
          } else {
            yazi(c, T(['Akıllı Ev', 'Smart Home']), 60, 60, 44, '#e2c08e', SERIF, 'left')
            for (let i = 0; i < 40; i++) {
              const v = 60 + 90 * Math.abs(Math.sin(i * 0.3)) + 50 * Math.sin(i * 0.11) ** 2
              c.fillStyle = i > 14 && i < 28 ? '#e2c08e' : '#3b5272'
              c.fillRect(60 + i * 23, 400 - v, 15, v)
            }
          }
          if (s.odak) {
            c.fillStyle = '#c2965a'
            c.beginPath()
            c.arc(w - 40, 34, 10, 0, 7)
            c.fill()
          }
        })
      }
    }
  },
  // Kitaplık: seçilen kitap raftan öne çıkar, spotu yanar
  kitaplik(c, detay) {
    const g = new THREE.Group(),
      w = detay ? 2 : 4.4,
      h = 2.7,
      n = detay ? 2 : 4,
      r = rasgele(21)
    kutuKoy(g, w, h, 0.02, MALZEME.ceviz, [0, h / 2, -0.16])
    for (let i = 0; i <= n; i++) kutuKoy(g, 0.05, h, 0.34, MALZEME.ceviz, [-w / 2 + (i * w) / n, h / 2, 0])
    const ry = [0.06, 0.5, 0.92, 1.34, 1.76, 2.18]
    for (const y of [...ry, h - 0.02]) kutuKoy(g, w, 0.035, 0.34, MALZEME.ceviz, [0, y, 0])
    const l = isikliMalzeme('#ffd9a0', 0)
    for (const y of ry.slice(1)) kutuKoy(g, w - 0.06, 0.008, 0.012, l, [0, y - 0.022, 0.15], { golge: false })
    for (let i = 0; i <= n; i++) kutuKoy(g, 0.052, h, 0.012, MALZEME.pirinc, [-w / 2 + (i * w) / n, h / 2, 0.172])
    const rk = [
        '#1f3a5f',
        '#7a3b1e',
        '#8c6a2f',
        '#2f5347',
        '#5a2430',
        '#d8c7a8',
        '#33302c',
        '#a9713d',
        '#e9dfcb',
        '#47618a'
      ].map(q => ozelMalzeme(q, 0.7)),
      bw = w / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 6; j++) {
        let x = -w / 2 + i * bw + 0.05
        const son = x + bw - 0.1
        if ((i * 7 + j * 3) % 5 === 1) {
          x += bw * 0.42
        }
        while (x < son - 0.05) {
          const k = 0.018 + r() * 0.032,
            b = 0.2 + r() * 0.13,
            d = 0.16 + r() * 0.06
          if (!(j === 2 && i === n >> 1 && x > -w / 2 + i * bw + 0.2 && x < -w / 2 + i * bw + 0.52))
            kutuKoy(g, k, b, d, rk[Math.floor(r() * 10)], [x + k / 2, ry[j] + 0.018 + b / 2, 0.03], {
              don: [0, 0, r() > 0.93 ? 0.12 : 0],
              golge: false
            })
          x += k + 0.002
          if (r() > 0.95) x += 0.08
        }
      }
    const x0 = -w / 2 + (n >> 1) * bw + 0.24,
      kt = KITAPLAR.map(([a, yz, renk], i) => {
        const d = hareketliGrup(g, [x0 + i * 0.055, ry[2] + 0.15, 0.05]),
          m = ozelMalzeme(renk, 0.55),
          t = tuval(256, 360, q => {
            q.fillStyle = renk
            q.fillRect(0, 0, 256, 360)
            q.strokeStyle = '#e2c08e'
            q.lineWidth = 4
            q.strokeRect(16, 16, 224, 328)
            q.beginPath()
            q.arc(128, 220, 46, P, 0)
            q.moveTo(82, 220)
            q.lineTo(82, 280)
            q.moveTo(174, 220)
            q.lineTo(174, 280)
            q.stroke()
            const s = T(a).split(' ')
            s.forEach((k, z) => yazi(q, k, 128, 60 + z * 32, s.length > 3 ? 26 : 32, '#f3ead9', SERIF))
            yazi(q, yz, 128, 318, 22, '#e2c08e')
          })
        kutuKoy(d, 0.045, 0.27, 0.19, m, [0, 0, 0], { r: 0.003 })
        duzlemKoy(d, 0.185, 0.262, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), [0.0235, 0, 0], {
          don: [0, P / 2, 0],
          uv: 1
        })
        for (const y of [-0.08, 0.08]) kutuKoy(d, 0.047, 0.006, 0.004, MALZEME.pirinc, [0, y, 0.096])
        return { d, f: 0, x: x0 + i * 0.055 }
      })
    const y = Promise.all([
      model(g, 'horse_head', [-w / 2 + bw * 0.74, ry[3] + 0.018, 0.02], 0.4, 0.8),
      model(g, 'brass_vase_03', [w / 2 - 0.25, ry[4] + 0.018, 0.03], 0, 1.5)
    ])
    return {
      g,
      y,
      tik(s, t, dt) {
        l.emissiveIntensity = yaklas(l.emissiveIntensity, s.on ? 1.6 : 0, dt)
        kt.forEach((k, i) => {
          k.f = yaklas(k.f, s.kitap === i ? 1 : 0, dt, 2.6)
          const e = yumusak(k.f)
          k.d.position.set(k.x * (1 - e * 0.4), ry[2] + 0.15 + e * 0.25, 0.05 + e * 0.72)
          k.d.rotation.y = -e * (P / 2 + (s.kitap === i ? Math.sin(t * 0.8) * 0.18 : 0))
          k.d.scale.setScalar(1 + e * 0.35)
        })
      }
    }
  },
  // Yazıcı: kâğıt içeriden çıkar
  yazici() {
    const g = new THREE.Group()
    kutuKoy(g, 0.46, 0.2, 0.36, MALZEME.beyaz, [0, 0.1, 0], { r: 0.025, seg: 4 })
    kutuKoy(g, 0.4, 0.02, 0.24, MALZEME.gri, [0, 0.205, -0.03], { r: 0.006 })
    kutuKoy(g, 0.36, 0.03, 0.01, MALZEME.siyah, [0, 0.09, 0.178])
    kutuKoy(g, 0.34, 0.008, 0.14, MALZEME.gri, [0, 0.06, 0.22])
    const l = isikliMalzeme('#7fb8ff', 1)
    kutuKoy(g, 0.06, 0.03, 0.004, l, [0.15, 0.16, 0.181], { golge: false })
    const t = tuval(212, 300, c => {
      c.fillStyle = '#fffdf7'
      c.fillRect(0, 0, 212, 300)
      c.strokeStyle = '#c2965a'
      c.lineWidth = 5
      for (const q of [60, 42, 24]) {
        c.beginPath()
        c.arc(106, 120, q, P, 0)
        c.lineTo(106 + q, 170)
        c.moveTo(106 - q, 120)
        c.lineTo(106 - q, 170)
        c.stroke()
      }
      yazi(c, 'Akıllı Ev', 106, 214, 30, '#1a2c47', SERIF)
      c.fillStyle = '#cfc6b5'
      for (let i = 0; i < 3; i++) c.fillRect(40, 240 + i * 14, 132, 5)
    })
    const k = kutuKoy(
      g,
      0.21,
      0.002,
      0.297,
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }),
      [0, 0.072, 0.05],
      {
        uv: 1,
        dyn: true
      }
    )
    return {
      g,
      b: 1.3,
      tik(s, z) {
        const q = sn(s._yaz),
          p = q < 1e8 ? yumusak(q / 4) : 0
        k.visible = p > 0.01
        k.position.z = 0.0 + p * 0.28
        k.rotation.x = p * 0.12
        l.emissiveIntensity = s.on ? (q < 4 ? 2 + 2 * Math.sin(z * 12) : 1.2) : 0
      }
    }
  },
  // Ses makinesi: çalışırken çevresine ses halkaları yayılır
  gurultu() {
    const g = new THREE.Group()
    kureKoy(g, 0.055, MALZEME.lacivert, [0, 0.042, 0], { seg: 40, seg2: 24 }).scale.y = 0.78
    silindirKoy(g, 0.04, 0.04, 0.006, MALZEME.pirinc, [0, 0.004, 0], { seg: 40 })
    for (let i = 0; i < 4; i++)
      halkaKoy(g, 0.052 - i * 0.009, 0.0012, MALZEME.pirinc, [0, 0.052 + i * 0.0085, 0], {
        don: [P / 2, 0, 0],
        seg: 40
      })
    const h = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.97, 1, 64),
        new THREE.MeshBasicMaterial({ color: '#e2c08e', transparent: true, opacity: 0, side: 2, depthWrite: false })
      )
      m.rotation.x = -P / 2
      m.position.y = 0.04
      m.userData.dyn = true
      g.add(m)
      return m
    })
    let a = 0
    return {
      g,
      b: 3,
      tik(s, t, dt) {
        a = yaklas(a, s.on ? 1 : 0, dt)
        h.forEach((m, i) => {
          const k = (t * 0.35 + i / 3) % 1
          m.scale.setScalar(0.07 + k * 0.3)
          m.material.opacity = (1 - k) * 0.6 * a
          m.visible = a > 0.01
        })
      }
    }
  },

  // --- Banyo ---
  // Akıllı ayna: saat ve hava durumu camın arkasından görünür
  ayna() {
    const g = new THREE.Group()
    kutuKoy(g, 1.5, 0.05, 0.5, MALZEME.lacivertMermer, [0, 0.84, 0.27], { r: 0.008 })
    kutuKoy(g, 1.44, 0.34, 0.44, MALZEME.ceviz, [0, 0.64, 0.25], { r: 0.008 })
    for (const x of [-0.36, 0.36]) kutuKoy(g, 0.3, 0.012, 0.02, MALZEME.pirinc, [x, 0.72, 0.48], { r: 0.005 })
    tornaKoy(
      g,
      [
        [0, 0],
        [0.1, 0],
        [0.19, 0.1],
        [0.2, 0.12],
        [0.19, 0.12],
        [0.09, 0.015],
        [0, 0.012]
      ],
      MALZEME.seramik,
      [0, 0.865, 0.28],
      { seg: 48 }
    )
    boruKoy(
      g,
      [
        [0, 0.87, 0.06],
        [0, 1.08, 0.06],
        [0, 1.12, 0.12],
        [0, 1.09, 0.18]
      ],
      0.011,
      MALZEME.pirinc,
      { seg: 24, s2: 12 }
    )
    for (const [x, y] of [
      [-0.5, 0.13],
      [-0.42, 0.1]
    ]) {
      silindirKoy(g, 0.028, 0.03, y, MALZEME.camKoyu, [x, 0.865 + y / 2, 0.2], { seg: 24 })
      silindirKoy(g, 0.008, 0.008, 0.04, MALZEME.pirinc, [x, 0.88 + y, 0.2], { seg: 10 })
    }
    const w = 1,
      h = 1.15,
      s = new THREE.Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(w / 2, h - w / 2)
    s.absarc(0, h - w / 2, w / 2, 0, P, false)
    s.closePath()
    const m = isikliMalzeme('#fff3df', 1)
    const f = new THREE.Mesh(new THREE.ShapeGeometry(s, 40), ozelMalzeme('#cdd9e0', 0.03, 1, { envMapIntensity: 1.5 }))
    f.position.set(0, 1.22, 0.032)
    g.add(f)
    const c = s.clone()
    c.holes = []
    const o = new THREE.Shape()
    o.moveTo(-w / 2 - 0.03, -0.03)
    o.lineTo(w / 2 + 0.03, -0.03)
    o.lineTo(w / 2 + 0.03, h - w / 2)
    o.absarc(0, h - w / 2, w / 2 + 0.03, 0, P, false)
    o.closePath()
    kalipKoy(g, o, 0.02, m, [0, 1.22, 0.004], { golge: false, cs: 40 })
    const t = tuval(512, 512, () => 0),
      e = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })
    duzlemKoy(g, 0.7, 0.7, e, [0, 1.75, 0.036], { uv: 1, dyn: true })
    let n0 = ''
    return {
      g,
      tik(q, z, dt) {
        m.emissiveIntensity = yaklas(m.emissiveIntensity, q.on ? 0.4 + (q.bri / 100) * 2 : 0, dt)
        e.opacity = yaklas(e.opacity, q.on && q.ekran !== 'yok' ? 1 : 0, dt)
        const d = new Date(),
          n = q.ekran + d.getMinutes() + T(['a', 'b'])
        if (n !== n0) {
          n0 = n
          t.ciz((c, w, h) => {
            c.clearRect(0, 0, w, h)
            const r = '#16263e'
            yazi(c, d.toTimeString().slice(0, 5), 256, 130, 130, r, SERIF)
            if (q.ekran === 'hava') {
              yazi(c, '24°  ' + T(['Antalya, parçalı bulutlu', 'Antalya, partly cloudy']), 256, 260, 34, r)
              yazi(c, T(['Deniz suyu 22°', 'Sea 22°']), 256, 310, 30, r)
            } else if (q.ekran === 'takvim')
              T([
                ['09.00  Grafik Animasyon', '13.30  Web Tasarımı', '19.00  Aile yemeği'],
                ['09:00  Graphic Animation', '13:30  Web Design', '19:00  Family dinner']
              ]).forEach((k, i) => yazi(c, k, 256, 250 + i * 52, 34, r))
            else if (q.ekran === 'haber')
              T([
                ['Bugün kendine', 'biraz zaman ayır.'],
                ['Take some time', 'for yourself today.']
              ]).forEach((k, i) => yazi(c, k, 256, 260 + i * 50, 38, r, SERIF))
          })
        }
      }
    }
  },
  // Duş: su başlıktan dökülür, sıcakken buhar çıkar
  dus() {
    const g = new THREE.Group()
    kutuKoy(g, 1.3, 0.05, 1.2, MALZEME.lacivertMermer, [0, 0.025, 0])
    kutuKoy(g, 1.3, 2.15, 0.012, MALZEME.cam, [0, 1.1, 0.6])
    kutuKoy(g, 0.012, 2.15, 0.6, MALZEME.cam, [-0.65, 1.1, 0.3])
    for (const x of [-0.65, 0.65]) kutuKoy(g, 0.02, 2.2, 0.02, MALZEME.pirinc, [x, 1.1, 0.6])
    kutuKoy(g, 1.3, 0.02, 0.02, MALZEME.pirinc, [0, 2.2, 0.6])
    silindirKoy(g, 0.15, 0.15, 0.012, MALZEME.pirinc, [0, 2.12, -0.1], { seg: 48 })
    boruKoy(
      g,
      [
        [0, 2.13, -0.1],
        [0, 2.2, -0.1],
        [0, 2.22, -0.3],
        [0, 2.22, -0.58]
      ],
      0.012,
      MALZEME.pirinc
    )
    kutuKoy(g, 0.1, 0.3, 0.02, MALZEME.siyah, [0.35, 1.2, -0.585], { r: 0.008 })
    const t = tuval(128, 256, () => 0),
      e = ekranMat(t)
    duzlemKoy(g, 0.085, 0.17, e, [0.35, 1.24, -0.574], { uv: 1, dyn: true })
    const n = 130,
      v = new Float32Array(n * 6),
      f = []
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.14 * Math.sqrt(i / n)
      f.push([Math.cos(a) * r, Math.sin(a) * r - 0.1, Math.random()])
    }
    const ge = new THREE.BufferGeometry()
    ge.setAttribute('position', new THREE.BufferAttribute(v, 3))
    const ls = new THREE.LineSegments(
      ge,
      new THREE.LineBasicMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.6 })
    )
    ls.frustumCulled = false
    ls.userData.dyn = true
    g.add(ls)
    const b = parcacik(g, 36, [0, 0.4, 0], { boy: 0.3, hiz: [0, 0.5, 0], yay: [0.45, 0.3, 0.4], omur: 3.4, op: 0.28 })
    let y = ''
    return {
      g,
      tik(s, z, dt) {
        ls.visible = s.on
        if (s.on) {
          f.forEach(([x, q, o], i) => {
            const h = 2.1 - ((z * 2.6 + o * 2) % 2.05)
            v.set([x * 1.25, h, q, x * 1.25, h - 0.09, q], i * 6)
          })
          ge.attributes.position.needsUpdate = true
        }
        b(s.on && (s.buhar || s.isi > 36), dt, s.buhar ? 1.6 : 0.8)
        const k = s.on + '' + s.isi
        if (k !== y) {
          y = k
          t.ciz((c, w, h) => {
            c.fillStyle = '#0b1320'
            c.fillRect(0, 0, w, h)
            yazi(c, s.isi + '°', 64, 110, 56, s.on ? '#e2a05c' : '#5d6d85', SERIF)
          })
        }
      }
    }
  },
  // Havluluk: ısınınca boruları kızarır, istenince havlu öne gelir
  havluluk() {
    const g = new THREE.Group(),
      p = isikliMalzeme('#ff7a3a', 0)
    p.color.set('#c2965a')
    p.metalness = 1
    p.roughness = 0.3
    for (const x of [-0.25, 0.25]) silindirKoy(g, 0.014, 0.014, 1, p, [x, 0, 0.07], { seg: 16 })
    for (let i = 0; i < 8; i++)
      silindirKoy(g, 0.01, 0.01, 0.5, p, [0, -0.43 + i * 0.123, 0.07], { don: [0, 0, P / 2], seg: 12 })
    for (const y of [-0.4, 0.4])
      for (const x of [-0.25, 0.25])
        silindirKoy(g, 0.008, 0.008, 0.07, MALZEME.pirinc, [x, y, 0.035], { don: [P / 2, 0, 0], seg: 10 })
    const h = hareketliGrup(g, [0, 0.1, 0.09])
    kutuKoy(h, 0.4, 0.55, 0.02, MALZEME.havlu, [0, -0.1, 0.012], { r: 0.009 })
    kutuKoy(h, 0.4, 0.4, 0.02, MALZEME.havlu, [0, -0.03, -0.035], { r: 0.009 })
    kutuKoy(h, 0.4, 0.02, 0.06, MALZEME.havlu, [0, 0.17, -0.01], { r: 0.009 })
    kutuKoy(h, 0.402, 0.03, 0.022, MALZEME.kadife, [0, -0.3, 0.0125])
    const q = parcacik(g, 14, [0, 0.2, 0.12], {
      boy: 0.1,
      hiz: [0, 0.16, 0.02],
      yay: [0.16, 0, 0.02],
      omur: 2.4,
      op: 0.22
    })
    return {
      g,
      tik(s, t, dt) {
        p.emissiveIntensity = yaklas(p.emissiveIntensity, s.on ? ((s.isi - 25) / 35) * 0.45 : 0, dt, 1.5)
        const k = sn(s._havlu),
          e = k < 6 ? yumusak(k / 1.1) * (1 - yumusak((k - 4.4) / 1.4)) : 0
        h.position.set(e * 0.05, 0.1 + e * 0.1, 0.09 + e * 0.45)
        h.rotation.set(0, e * Math.sin(t * 1.4) * 0.3, 0)
        q(s.on && s.isi > 42, dt)
      }
    }
  },
  // Akıllı klozet: kapak açılır, sifon çekilir, gece ışığı yanar
  klozet() {
    const g = new THREE.Group()
    const s = new THREE.Shape()
    s.moveTo(-0.18, 0)
    s.lineTo(0.18, 0)
    s.lineTo(0.19, 0.28)
    s.absellipse(0, 0.28, 0.19, 0.26, 0, P, false)
    s.lineTo(-0.18, 0)
    const d = kalipKoy(g, s, 0.12, MALZEME.seramik, [0, 0.42, 0.04], { don: [P / 2, 0, 0], pah: 0.012, cs: 30 })
    tornaKoy(
      g,
      [
        [0, 0],
        [0.1, 0],
        [0.13, 0.1],
        [0.17, 0.26],
        [0.17, 0.28],
        [0, 0.28]
      ],
      MALZEME.seramik,
      [0, 0.06, 0.3],
      { seg: 36 }
    ).scale.z = 1.25
    kutuKoy(g, 0.38, 0.62, 0.12, MALZEME.lacivertMermer, [0, 0.6, -0.0])
    kutuKoy(g, 0.2, 0.12, 0.006, MALZEME.pirinc, [0, 0.8, 0.063], { r: 0.003 })
    const k = hareketliGrup(g, [0, 0.435, 0.06]),
      q = kalipKoy(k, s, 0.018, MALZEME.beyaz, [0, 0.02, 0], { don: [P / 2, 0, 0], cs: 30 })
    const l = isikliMalzeme('#7fb8ff', 0)
    halkaKoy(g, 0.13, 0.006, l, [0, 0.425, 0.32], { don: [P / 2, 0, 0], golge: false }).scale.y = 1.25
    const su = parcacik(g, 30, [0, 0.34, 0.3], {
      renk: '#9fd8ee',
      boy: 0.05,
      hiz: [0, -0.1, 0],
      yay: [0.08, 0, 0.1],
      omur: 0.7,
      op: 0.9
    })
    return {
      g,
      tik(s, t, dt) {
        k.rotation.x = yaklas(k.rotation.x, s.kapak ? -1.75 : 0, dt, 2.6)
        l.emissiveIntensity = s.gece && (genel.gece || s.kapak) ? 2 : 0
        su(sn(s._sifon) < 3, dt)
      }
    }
  },
  // Banyo havalandırması: pervane hızına göre döner
  fan() {
    const g = new THREE.Group()
    halkaKoy(g, 0.12, 0.012, MALZEME.beyaz, [0, -0.008, 0], { don: [P / 2, 0, 0], seg: 48 })
    silindirKoy(g, 0.118, 0.118, 0.004, MALZEME.siyah, [0, -0.002, 0], { seg: 48 })
    const f = hareketliGrup(g, [0, -0.014, 0])
    for (let i = 0; i < 6; i++)
      kutuKoy(
        f,
        0.085,
        0.003,
        0.04,
        MALZEME.beyaz,
        [Math.cos((i / 6) * 2 * P) * 0.055, 0, Math.sin((i / 6) * 2 * P) * 0.055],
        {
          don: [0.5, (-i / 6) * 2 * P, 0]
        }
      )
    silindirKoy(f, 0.022, 0.022, 0.012, MALZEME.pirinc, [0, 0, 0], { seg: 24 })
    let h = 0
    const p = parcacik(g, 16, [0, -0.5, 0], { boy: 0.06, hiz: [0, 0.3, 0], yay: [0.14, 0, 0.14], omur: 1.5, op: 0.22 })
    return {
      g,
      b: 3,
      alttan: 1,
      tik(s, t, dt) {
        h = yaklas(h, s.on ? s.hiz * 4 : 0, dt, 1.5)
        f.rotation.y += h * dt
        p(s.on, dt)
      }
    }
  },
  // Çamaşır ve kurutma makineleri aynı gövdeyi kullanır (aşağıdaki makine işlevi)
  camasir: () => makine('#a7c4d8', 1),
  kurutucu: () => makine('#e8c79a', 0),
  // Küvet: yavaşça dolar, köpük eklenir, oyuncak ördek suyun üstünde yüzer
  kuvet() {
    const g = new THREE.Group()
    const p = []
    for (let i = 0; i <= 14; i++) {
      const a = i / 14
      p.push([0.3 + 0.12 * Math.pow(a, 0.5) + (a > 0.9 ? (a - 0.9) * 0.4 : 0), a * 0.56])
    }
    const n = p.map(q => [q[0] - 0.035, Math.max(0.05, q[1])]).reverse()
    const t = tornaKoy(g, [[0, 0], ...p, ...n, [0, 0.06]], MALZEME.seramik, [0, 0.02, 0], { seg: 64 })
    t.scale.x = 1.95
    halkaKoy(g, 0.31, 0.02, MALZEME.pirinc, [0, 0.03, 0], { don: [P / 2, 0, 0], seg: 64 }).scale.x = 1.95
    boruKoy(
      g,
      [
        [0.2, 0, -0.5],
        [0.2, 0.85, -0.5],
        [0.2, 0.92, -0.44],
        [0.2, 0.9, -0.28],
        [0.2, 0.84, -0.25]
      ],
      0.014,
      MALZEME.pirinc,
      { seg: 30, s2: 12 }
    )
    const su = silindirKoy(g, 0.4, 0.4, 0.004, MALZEME.su, [0, 0.2, 0], { seg: 48, dyn: true, golge: false })
    su.scale.x = 1.95
    const ak = silindirKoy(g, 0.01, 0.012, 0.5, MALZEME.su, [0.2, 0.56, -0.25], { seg: 12, dyn: true, golge: false })
    const kp = hareketliGrup(g)
    const r = rasgele(4)
    for (let i = 0; i < 46; i++)
      kureKoy(kp, 0.03 + r() * 0.05, MALZEME.beyaz, [(r() - 0.5) * 1.2, 0, (r() - 0.5) * 0.5], {
        seg: 12,
        seg2: 8,
        golge: false
      })
    const o = hareketliGrup(g, [0, 0.3, 0])
    const y = model(o, 'rubber_duck_toy', [0, -0.02, 0], 0.6, 0.55)
    let h = 0
    return {
      g,
      y,
      tik(s, z, dt) {
        h = s.on ? Math.min(1, h + dt / 7) : Math.max(0, h - dt / 4)
        const u = 0.09 + h * 0.39
        su.visible = h > 0.01
        su.position.y = u
        ak.visible = s.on && h < 0.98
        kp.visible = s.kopuk && h > 0.1
        kp.position.y = u + 0.01
        const v = sn(s._vak),
          j = v < 1 ? Math.sin(v * P * 3) * 0.1 * (1 - v) : 0
        o.position.set(
          -0.25 + Math.sin(z * 0.3) * 0.2 * h,
          u + 0.01 + Math.sin(z * 1.6) * 0.012 * h + Math.abs(j),
          0.05
        )
        o.rotation.set(Math.sin(z * 1.3) * 0.08 * h, Math.sin(z * 0.4) * 0.8 + j * 4, j)
      }
    }
  },

  // --- Balkon ---
  // Balkon sulaması: damlalar saksılara düşer, sulanan bitkiler canlanır
  sulama() {
    const g = new THREE.Group()
    kutuKoy(g, 1.7, 0.42, 0.4, MALZEME.traverten, [0, 0.21, 0], { r: 0.015 })
    kutuKoy(g, 1.72, 0.03, 0.42, MALZEME.pirinc, [0, 0.4, 0])
    kutuKoy(g, 1.6, 0.03, 0.32, MALZEME.toprak, [0, 0.418, 0])
    boruKoy(
      g,
      [
        [-0.78, 0.46, 0],
        [0, 0.47, 0.02],
        [0.78, 0.46, 0]
      ],
      0.008,
      MALZEME.siyah
    )
    const y = [],
      r = rasgele(8),
      c = ['#d8677a', '#f2e2c0', '#b5472f', '#e0a458'].map(q => ozelMalzeme(q, 0.6, 0, { side: 2 }))
    for (let i = 0; i < 13; i++) {
      const d = hareketliGrup(g, [-0.7 + i * 0.117, 0.42, (r() - 0.5) * 0.2]),
        h = 0.25 + r() * 0.3
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + r(),
          b = 0.13 + r() * 0.09
        yaprakKoy(d, [0, 0.01 + k * 0.016, 0], a, 0.35 + k * 0.075, b, b * 0.42)
      }
      silindirKoy(d, 0.004, 0.005, h, MALZEME.yaprak, [0, h / 2, 0], { seg: 6 })
      const f = hareketliGrup(d, [0, h, 0])
      for (const [n, u, e, t] of [
        [11, 0.05, 0.02, 1.32],
        [9, 0.036, 0.017, 0.98]
      ])
        for (let k = 0; k < n; k++) yaprakKoy(f, [0, 0, 0], (k / n) * 2 * P + t, t, u, e, c[i % 4])
      kureKoy(f, 0.014, MALZEME.pirinc, [0, 0.004, 0], { seg: 8, seg2: 6 })
      y.push([d, f])
    }
    const p = parcacik(g, 90, [0, 0.47, 0], {
      renk: '#bfe6ff',
      boy: 0.022,
      hiz: [0, 0.5, 0],
      yay: [0.75, 0, 0.04],
      omur: 1,
      op: 1,
      sal: 0.12
    })
    const l = led(g, [0.8, 0.3, 0.204], 0.008, '#5fb0ff')
    return {
      g,
      tik(s, t, dt) {
        const q = sn(s._su),
          a = q < 8,
          b = q < 3600 ? 1 : 0.86
        y.forEach(([d, f], i) => {
          d.rotation.z = Math.sin(t * 1.1 + i) * 0.05
          d.scale.setScalar(yaklas(d.scale.x, b, dt, 0.8))
          f.rotation.x = a ? Math.sin(t * 12 + i) * 0.1 : 0
        })
        p(a, dt)
        l.emissiveIntensity = a ? 4 : s.oto ? 1.4 : 0.2
      }
    }
  },
  // Tente: çizgili branda. Kumaş kendi ağırlığıyla sarkar, önünde dalgalı etek vardır
  tente(c, d) {
    const g = new THREE.Group(),
      w = d ? 3 : 11.2,
      en = w - 0.1,
      cizgi = 32 // dokudaki çizgi sayısı (5 metrede)
    kutuKoy(g, w, 0.12, 0.14, MALZEME.pirincKoyu, [0, 0, 0.07], { r: 0.03 })
    const t = tuval(1024, 256, c2 => {
      const r = rasgele(5)
      for (let i = 0; i < cizgi; i++) {
        c2.fillStyle = i % 2 ? '#e9dcc4' : '#253a5c'
        c2.fillRect(i * 32, 0, 32, 256)
        c2.fillStyle = '#0000001f'
        c2.fillRect(i * 32, 0, 1.5, 256)
      }
      // Dokuma izi ve güneşin soldurduğu yerler
      for (let y = 0; y < 256; y += 2) {
        c2.fillStyle = `rgba(${r() < 0.5 ? '255,244,222' : '20,16,10'},${0.02 + r() * 0.05})`
        c2.fillRect(0, y, 1024, 1)
      }
      for (let x = 0; x < 1024; x += 3) {
        c2.fillStyle = `rgba(20,16,10,${r() * 0.06})`
        c2.fillRect(x, 0, 1, 256)
      }
      const s = c2.createLinearGradient(0, 0, 0, 256)
      s.addColorStop(0, '#fff2d400')
      s.addColorStop(1, '#fff2d430')
      c2.fillStyle = s
      c2.fillRect(0, 0, 1024, 256)
    })
    t.wrapS = THREE.RepeatWrapping
    t.repeat.x = w / 5
    const kumas = new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: 2 }),
      k = hareketliGrup(g, [0, 0, 0.12])
    k.rotation.x = 0.17
    // Branda: boyu 0-1 arası bir düzlem, açıldıkça uzar ve sarkar
    const yuzey = new THREE.PlaneGeometry(en, 1, Math.round(en * 6), 14),
      n = yuzey.attributes.position
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i),
        z = 0.5 - n.getY(i)
      n.setXYZ(i, x, -Math.sin(z * P) * 0.055 + Math.sin(x * 5.2) * 0.008 * z, z)
    }
    yuzey.computeVertexNormals()
    const m = parcaKoy(k, yuzey, kumas, [0, 0, 0], { uv: 1, dyn: true })
    // Etek: her çizginin ucu yuvarlak kesilir
    const dis = Math.round((en / 5) * cizgi),
      e1 = en / dis,
      sekil = new THREE.Shape()
    sekil.moveTo(-en / 2, 0)
    for (let i = 0; i < dis; i++) {
      const x = -en / 2 + i * e1
      sekil.lineTo(x, -0.1)
      sekil.quadraticCurveTo(x + e1 / 2, -0.175, x + e1, -0.1)
    }
    sekil.lineTo(en / 2, 0)
    const eg = new THREE.ShapeGeometry(sekil, 6),
      ep = eg.attributes.position,
      eu = eg.attributes.uv
    for (let i = 0; i < ep.count; i++) eu.setXY(i, ep.getX(i) / en + 0.5, 0.9 + ep.getY(i))
    const u = hareketliGrup(k, [0, 0, 1])
    kutuKoy(u, en, 0.05, 0.04, MALZEME.pirincKoyu, [0, 0, 0], { r: 0.01 })
    parcaKoy(u, eg, kumas, [0, -0.02, 0.012], { uv: 1 })
    let a = -1
    return {
      g,
      tik(s, z, dt) {
        const once = a
        a = a < 0 ? s.acik / 100 : yaklas(a, s.acik / 100, dt, 1.2)
        const boy = 0.08 + a * 2
        m.scale.set(1, Math.max(0.05, a), boy)
        u.position.z = boy
        u.rotation.x = Math.sin(z * 1.3) * 0.08 * a
        return Math.abs(once - a) > 0.001
      }
    }
  },
  // Hava istasyonu: pervane hava durumuna göre hızlanır
  istasyon() {
    const g = new THREE.Group()
    silindirKoy(g, 0.018, 0.018, 1.7, MALZEME.beyaz, [0, 0.85, 0], { seg: 16 })
    silindirKoy(g, 0.1, 0.12, 0.03, MALZEME.beyaz, [0, 0.015, 0], { seg: 32 })
    const f = hareketliGrup(g, [0, 1.72, 0])
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 2 * P
      silindirKoy(f, 0.004, 0.004, 0.14, MALZEME.siyah, [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07], {
        don: [0, -a, P / 2],
        seg: 6
      })
      kureKoy(f, 0.032, MALZEME.pirinc, [Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], {
        yari: 1,
        don: [P / 2, 0, -a]
      }).material.side = 2
    }
    const o = hareketliGrup(g, [0, 1.55, 0])
    kutuKoy(o, 0.22, 0.006, 0.006, MALZEME.pirinc, [0, 0, 0])
    kutuKoy(o, 0.07, 0.06, 0.004, MALZEME.pirinc, [-0.12, 0, 0])
    for (let i = 0; i < 5; i++)
      silindirKoy(g, 0.065, 0.065, 0.012, MALZEME.beyaz, [0, 1.22 + i * 0.024, 0], { seg: 32 })
    kutuKoy(g, 0.14, 0.09, 0.02, MALZEME.beyaz, [0, 1.02, 0.02], { r: 0.01 })
    const l = led(g, [0.05, 1.02, 0.032], 0.005)
    return {
      g,
      tik(s, t, dt) {
        const h = { gunesli: 2, bulutlu: 5, yagmurlu: 11 }[genel.hava]
        f.rotation.y += h * dt
        o.rotation.y = Math.sin(t * 0.3) * 0.6
        l.emissiveIntensity = s.on ? 2 : 0
      }
    }
  },
  // Güneş paneli: eğimi ayarlanır, güneşli havada ürettiği enerji parçacıklarla görünür
  gunes() {
    const g = new THREE.Group()
    const t = tuval(512, 320, (c, w, h) => {
      c.fillStyle = '#0c1a33'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 5; j++) {
          const s = c.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64)
          s.addColorStop(0, '#1c3a6b')
          s.addColorStop(1, '#0f2144')
          c.fillStyle = s
          c.fillRect(i * 64 + 3, j * 64 + 3, 58, 58)
          c.strokeStyle = 'rgba(200,210,225,.35)'
          c.beginPath()
          c.moveTo(i * 64 + 22, j * 64)
          c.lineTo(i * 64 + 22, j * 64 + 64)
          c.moveTo(i * 64 + 42, j * 64)
          c.lineTo(i * 64 + 42, j * 64 + 64)
          c.stroke()
        }
    })
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, metalness: 0.5 }),
      k = hareketliGrup(g, [0, 0.5, 0])
    kutuKoy(k, 1.5, 0.03, 0.94, MALZEME.celik, [0, 0, 0], { r: 0.008 })
    duzlemKoy(k, 1.46, 0.9, m, [0, 0.0165, 0], { don: [-P / 2, 0, 0], uv: 1 })
    for (const x of [-0.6, 0.6]) {
      silindirKoy(g, 0.018, 0.018, 0.5, MALZEME.celik, [x, 0.25, 0], { seg: 12 })
      kutuKoy(g, 0.05, 0.02, 0.5, MALZEME.celik, [x, 0.01, 0])
    }
    const p = parcacik(g, 22, [0, 0.6, 0], {
      renk: '#ffd98a',
      boy: 0.03,
      hiz: [0, 0.3, 0],
      yay: [0.65, 0, 0.3],
      omur: 2.2,
      op: 0.8,
      ek: true
    })
    return {
      g,
      tik(s, z, dt) {
        k.rotation.x = yaklas(k.rotation.x, (s.aci * P) / 180, dt, 2)
        p(s.on && !genel.gece && genel.hava === 'gunesli', dt)
      }
    }
  },

  // --- Koridor ---
  // Giriş kapısı ve akıllı kilit: sürgü çekilir, kapı açılır
  kilit() {
    const g = new THREE.Group(),
      k = hareketliGrup(g, [-0.5, 0, 0])
    kutuKoy(g, 1.16, 0.06, 0.14, MALZEME.pirinc, [0, 2.33, -0.02])
    for (const x of [-0.55, 0.55]) kutuKoy(g, 0.06, 2.33, 0.14, MALZEME.pirinc, [x, 1.165, -0.02])
    kutuKoy(k, 1, 2.28, 0.055, MALZEME.ceviz, [0.5, 1.15, 0], { r: 0.006 })
    for (const [y, h] of [
      [0.55, 0.8],
      [1.65, 0.95]
    ])
      for (const s of [-1, 1]) {
        kutuKoy(k, 0.7, 0.012, 0.01, MALZEME.pirinc, [0.5, y + (s * h) / 2, 0.03])
        kutuKoy(k, 0.012, h, 0.01, MALZEME.pirinc, [0.5 + s * 0.35, y, 0.03])
      }
    kutuKoy(k, 0.065, 0.34, 0.035, MALZEME.siyah, [0.92, 1.08, 0.04], { r: 0.014, seg: 4 })
    silindirKoy(k, 0.009, 0.009, 0.13, MALZEME.pirinc, [0.87, 1, 0.075], { don: [0, 0, P / 2], seg: 14 })
    const t = tuval(96, 160, () => 0)
    duzlemKoy(k, 0.048, 0.08, ekranMat(t), [0.92, 1.18, 0.0585], { uv: 1, dyn: true })
    const h = isikliMalzeme('#7fe0a8', 1)
    halkaKoy(k, 0.016, 0.002, h, [0.92, 1.1, 0.0585], { golge: false })
    const su = kutuKoy(k, 0.03, 0.03, 0.03, MALZEME.pirinc, [0.99, 1.08, 0], { dyn: true })
    let a = 0,
      b = 0,
      y = ''
    return {
      g,
      tik(s, z, dt) {
        const ac = sn(s._ac) < 5
        a = yaklas(a, ac && !s.kilitli ? 1 : 0, dt, 1.6)
        b = yaklas(b, s.kilitli ? 1 : 0, dt, 6)
        k.rotation.y = a * 1.25
        su.position.x = 0.985 + b * 0.03
        h.emissive.set(s.kilitli ? '#ff6a4a' : '#7fe0a8')
        h.emissiveIntensity = 2.4
        const n = '' + s.kilitli + (sn(s._yuz) < 3)
        if (n !== y) {
          y = n
          t.ciz((c, w, q) => {
            c.fillStyle = '#0b1320'
            c.fillRect(0, 0, w, q)
            c.strokeStyle = s.kilitli ? '#e2896a' : '#7fe0a8'
            c.lineWidth = 6
            c.strokeRect(28, 76, 40, 34)
            c.beginPath()
            c.arc(s.kilitli ? 48 : 60, 74, 14, P, 0)
            c.stroke()
          })
        }
      }
    }
  },
  // Görüntülü kapı zili: ekranında kapının önü görünür, çalınca ışığı yanıp söner
  zil() {
    const g = new THREE.Group()
    kutuKoy(g, 0.15, 0.22, 0.022, MALZEME.siyah, [0, 0, 0.011], { r: 0.01, seg: 4 })
    const t = tuval(280, 360, () => 0),
      m = ekranMat(t)
    duzlemKoy(g, 0.135, 0.174, m, [0, 0.015, 0.0225], { uv: 1, dyn: true })
    const h = isikliMalzeme('#e2c08e', 1)
    silindirKoy(g, 0.011, 0.011, 0.006, h, [0, -0.092, 0.023], { don: [P / 2, 0, 0], seg: 24, golge: false })
    let n0 = -9
    return {
      g,
      b: 4,
      tik(s, z) {
        const c2 = sn(s._cal) < 6
        h.emissiveIntensity = c2 ? 3 + 3 * Math.sin(z * 14) : 1
        if (z - n0 < 0.5) return
        n0 = z
        m.color.setScalar(s.on ? 1 : 0.03)
        t.ciz((c, w, q) => kameraCiz(c, w, q, 'kapi', z, c2))
      }
    }
  },
  // Koridor kamerası: başını çevirir, kayıttayken ışığı yanar
  kamera() {
    const g = new THREE.Group()
    silindirKoy(g, 0.05, 0.05, 0.02, MALZEME.beyaz, [0, 0.12, 0.0], { don: [P / 2, 0, 0], seg: 32 })
    boruKoy(
      g,
      [
        [0, 0.12, 0.01],
        [0, 0.12, 0.07],
        [0, 0.07, 0.1]
      ],
      0.012,
      MALZEME.beyaz
    )
    const k = hareketliGrup(g, [0, 0.03, 0.1])
    silindirKoy(k, 0.048, 0.048, 0.16, MALZEME.beyaz, [0, 0, 0.04], { don: [P / 2, 0, 0], seg: 36 })
    silindirKoy(k, 0.044, 0.044, 0.01, MALZEME.siyah, [0, 0, 0.122], { don: [P / 2, 0, 0], seg: 36 })
    kureKoy(k, 0.02, MALZEME.camKoyu, [0, 0, 0.12])
    halkaKoy(k, 0.049, 0.004, MALZEME.pirinc, [0, 0, 0.11], { seg: 40 })
    const l = led(k, [0.028, 0.02, 0.128], 0.004, '#ff5a3a')
    return {
      g,
      b: 2,
      tik(s, t, dt) {
        k.rotation.set(0.35, yaklas(k.rotation.y, s.on ? (s.yon * P) / 180 + Math.sin(t * 0.35) * 0.25 : 0, dt), 0)
        l.emissiveIntensity = s.on && s.kayit !== 'yok' ? 1.5 + 1.5 * Math.sin(t * 3) : 0
      }
    }
  },
  // Hareket sensörü: algılama halkaları hassasiyete göre büyür
  hareket() {
    const g = new THREE.Group()
    kutuKoy(g, 0.065, 0.09, 0.03, MALZEME.beyaz, [0, 0, 0.015], { r: 0.012, seg: 4 })
    kureKoy(g, 0.026, ozelMalzeme('#e9eef0', 0.35), [0, 0.006, 0.026], { seg: 28, seg2: 18 })
    const l = led(g, [0, -0.034, 0.031], 0.004)
    const d = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.96, 1, 40, 1, P * 1.2, P * 0.6),
        new THREE.MeshBasicMaterial({ color: '#e2c08e', transparent: true, opacity: 0, side: 2, depthWrite: false })
      )
      m.position.set(0, 0, 0.04)
      m.rotation.x = -0.5
      m.userData.dyn = true
      g.add(m)
      return m
    })
    return {
      g,
      b: 4,
      tik(s, t) {
        l.emissiveIntensity = s.on ? 1 + 2 * Math.max(0, Math.sin(t * 2)) : 0
        d.forEach((m, i) => {
          const k = (t * 0.4 + i / 3) % 1
          m.scale.setScalar(0.03 + k * 0.03 * s.hassas)
          m.material.opacity = s.on ? (1 - k) * 0.5 : 0
        })
      }
    }
  },
  // Alarm paneli: evde, gece ve dışarıda durumlarını gösterir
  alarmpanel() {
    const g = new THREE.Group()
    kutuKoy(g, 0.2, 0.14, 0.02, MALZEME.beyaz, [0, 0, 0.01], { r: 0.009, seg: 4 })
    const t = tuval(440, 300, () => 0)
    duzlemKoy(g, 0.18, 0.122, ekranMat(t), [0, 0, 0.0205], { uv: 1, dyn: true })
    let y = ''
    return {
      g,
      b: 4,
      tik(s) {
        const n = s.on + s.mod + T(['a', 'b'])
        if (n === y) return
        y = n
        t.ciz((c, w, h) => {
          c.fillStyle = s.on ? '#12233a' : '#14181f'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = s.on ? '#e2c08e' : '#5d6d85'
          c.lineWidth = 8
          c.beginPath()
          c.moveTo(220, 50)
          c.lineTo(276, 72)
          c.quadraticCurveTo(276, 140, 220, 164)
          c.quadraticCurveTo(164, 140, 164, 72)
          c.closePath()
          c.stroke()
          if (s.on) {
            c.beginPath()
            c.moveTo(196, 104)
            c.lineTo(214, 122)
            c.lineTo(248, 86)
            c.stroke()
          }
          yazi(
            c,
            T(
              s.on
                ? {
                    evde: ['Evde koruma', 'Armed: home'],
                    gece: ['Gece koruması', 'Armed: night'],
                    disari: ['Tam koruma', 'Armed: away']
                  }[s.mod]
                : ['Alarm kapalı', 'Disarmed']
            ),
            220,
            226,
            36,
            '#f3ead9',
            SERIF
          )
        })
      }
    }
  },
  // Ayakkabılık: kapaklar açılır, seçilen çift öne çıkar, UV ışığı temizler
  ayakkabi() {
    const g = new THREE.Group(),
      w = 1.3,
      h = 1.05
    for (const y of [0.03, 0.37, 0.7, h]) kutuKoy(g, w, 0.03, 0.34, MALZEME.ceviz, [0, y, 0])
    for (const x of [-w / 2, 0, w / 2]) kutuKoy(g, 0.025, h, 0.34, MALZEME.ceviz, [x, h / 2, 0])
    kutuKoy(g, w, h, 0.012, MALZEME.ceviz, [0, h / 2, -0.165])
    kutuKoy(g, w + 0.04, 0.03, 0.38, MALZEME.mermerMat, [0, h + 0.03, 0], { r: 0.006 })
    const uv = isikliMalzeme('#8fa8ff', 0)
    for (const y of [0.35, 0.68, 1.03]) kutuKoy(g, w - 0.06, 0.008, 0.012, uv, [0, y, 0.1], { golge: false })
    const cift = (x, y, m, tip) => {
      const d = hareketliGrup(g, [x, y + 0.015, 0])
      for (const q of [-0.055, 0.055]) {
        kutuKoy(d, 0.085, 0.025, 0.25, tip === 1 ? MALZEME.beyaz : MALZEME.siyah, [q, 0.0125, 0], { r: 0.012 })
        kutuKoy(d, 0.078, 0.07, 0.13, m, [q, 0.06, -0.055], { r: 0.03, seg: 4 })
        kutuKoy(d, 0.076, 0.045, 0.13, m, [q, 0.045, 0.055], { r: 0.022, seg: 4 })
        if (tip === 2) kutuKoy(d, 0.078, 0.14, 0.1, m, [q, 0.13, -0.065], { r: 0.03, seg: 4 })
      }
      return d
    }
    const l = [
      cift(-0.45, 0.37, MALZEME.beyaz, 1),
      cift(-0.2, 0.37, MALZEME.karamel, 0),
      cift(0.2, 0.37, MALZEME.deri, 2),
      cift(0.45, 0.37, MALZEME.lacivert, 1),
      cift(-0.45, 0.7, MALZEME.kan, 1),
      cift(-0.2, 0.7, MALZEME.siyah, 0),
      cift(0.2, 0.7, MALZEME.siyah, 2),
      cift(0.45, 0.7, MALZEME.karamel, 1),
      cift(-0.32, 0.03, MALZEME.gri, 1),
      cift(0.3, 0.03, MALZEME.deri, 0)
    ]
    const kp = [
      [-w / 2, 1],
      [w / 2, -1]
    ].map(([x, y]) => {
      const k = hareketliGrup(g, [x, h / 2, 0.17])
      kutuKoy(k, w / 2 - 0.006, h - 0.02, 0.018, MALZEME.lacivert, [(y * w) / 4, 0, 0.009], { r: 0.004 })
      kutuKoy(k, 0.01, 0.24, 0.016, MALZEME.pirinc, [y * (w / 2 - 0.05), 0.1, 0.026], { r: 0.004 })
      for (let i = 0; i < 5; i++) kutuKoy(k, 0.3, 0.004, 0.004, MALZEME.pirinc, [(y * w) / 4, -0.2 - i * 0.035, 0.019])
      return [k, y]
    })
    let a = 0
    const sec = { spor: 0, klasik: 5, bot: 2 }
    return {
      g,
      tik(s, t, dt) {
        a = yaklas(a, s.acik ? 1 : 0, dt, 2.8)
        kp.forEach(([k, y]) => {
          k.rotation.y = -y * a * 1.9
        })
        uv.emissiveIntensity = yaklas(uv.emissiveIntensity, s.uv ? 3.5 : a * 0.5, dt)
        uv.emissive.set(s.uv ? '#6f7dff' : '#ffe0b4')
        l.forEach((d, i) => {
          const e = s.acik && sec[s.secim] === i
          d.userData.f = yaklas(d.userData.f || 0, e ? 1 : 0, dt, 2.6)
          const f = d.userData.f
          d.position.z = f * 0.42
          d.rotation.y = f * (Math.sin(t * 0.9) * 0.4 + 0.3)
          d.position.y =
            [0.385, 0.385, 0.385, 0.385, 0.715, 0.715, 0.715, 0.715, 0.045, 0.045][i] +
            Math.sin(f * P) * 0.04 +
            f * 0.05
        })
      }
    }
  },
  // Duvar saati: akrep, yelkovan ve saniye gerçek saati gösterir
  foto() {
    const g = new THREE.Group()
    silindirKoy(g, 0.24, 0.24, 0.03, MALZEME.mermerMat, [0, 0, 0.015], { don: [P / 2, 0, 0], seg: 64 })
    halkaKoy(g, 0.24, 0.014, MALZEME.pirinc, [0, 0, 0.025], { seg: 72 })
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * P
      kutuKoy(
        g,
        i % 3 ? 0.006 : 0.011,
        i % 3 ? 0.025 : 0.045,
        0.005,
        MALZEME.pirincKoyu,
        [Math.sin(a) * 0.195, Math.cos(a) * 0.195, 0.032],
        { don: [0, 0, -a] }
      )
    }
    const q = [
      [0.11, 0.011],
      [0.165, 0.007],
      [0.18, 0.003]
    ].map(([b, w], i) => {
      const d = hareketliGrup(g, [0, 0, 0.036 + i * 0.003])
      kutuKoy(d, w, b, 0.003, i === 2 ? MALZEME.kan : MALZEME.lacivert, [0, b / 2 - 0.02, 0])
      return d
    })
    silindirKoy(g, 0.012, 0.012, 0.014, MALZEME.pirinc, [0, 0, 0.042], { don: [P / 2, 0, 0], seg: 20 })
    return {
      g,
      b: 1.6,
      tik() {
        const d = new Date(),
          s = d.getSeconds() + d.getMilliseconds() / 1000,
          m = d.getMinutes() + s / 60,
          h = (d.getHours() % 12) + m / 60
        q[0].rotation.z = (-h / 12) * 2 * P
        q[1].rotation.z = (-m / 60) * 2 * P
        q[2].rotation.z = (-s / 60) * 2 * P
      }
    }
  }
}
// Çamaşır ve kurutma makinesinin ortak gövdesi: su verilirse çamaşır, verilmezse kurutma
function makine(renk, su) {
  const g = new THREE.Group()
  kutuKoy(g, 0.6, 0.85, 0.58, MALZEME.beyaz, [0, 0.425, 0], { r: 0.02 })
  halkaKoy(g, 0.19, 0.026, MALZEME.krom, [0, 0.4, 0.295], { seg: 56 })
  silindirKoy(g, 0.18, 0.18, 0.01, MALZEME.siyah, [0, 0.4, 0.288], { don: [P / 2, 0, 0], seg: 48 })
  const t = hareketliGrup(g, [0, 0.4, 0.292])
  const r = ['#1d2f4d', '#6d2230', '#efe6d6', '#b07a45'].map(c => ozelMalzeme(c, 0.9))
  for (let i = 0; i < 9; i++)
    kureKoy(
      t,
      0.05,
      r[i % 4],
      [Math.cos(i * 2.4) * 0.1 * Math.sqrt(i / 9 + 0.1), Math.sin(i * 2.4) * 0.1 * Math.sqrt(i / 9 + 0.1) - 0.05, 0],
      { seg: 12, seg2: 8, golge: false }
    ).scale.z = 0.25
  const c = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 40, 16, 0, P * 2, 0, P / 2.6),
    ozelMalzeme(renk, 0.03, 0, { transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 2 })
  )
  c.rotation.x = P / 2
  c.scale.z = 1
  c.position.set(0, 0.4, 0.235)
  c.userData.dyn = true
  g.add(c)
  kutuKoy(g, 0.56, 0.1, 0.012, MALZEME.camKoyu, [0, 0.77, 0.29], { r: 0.005 })
  silindirKoy(g, 0.03, 0.032, 0.025, MALZEME.pirinc, [0.0, 0.77, 0.305], { don: [P / 2, 0, 0], seg: 32 })
  const x = tuval(200, 80, () => 0)
  duzlemKoy(g, 0.13, 0.052, ekranMat(x), [0.19, 0.77, 0.2972], { uv: 1, dyn: true })
  const k = parcacik(g, 22, [0, 0.34, 0.31], {
    renk: '#e9f6ff',
    boy: 0.035,
    hiz: [0, 0.06, 0],
    yay: [0.13, 0.05, 0],
    omur: 1.6,
    op: 0.8
  })
  let h = 0,
    n0 = ''
  return {
    g,
    tik(s, z, dt) {
      h = yaklas(h, s.on ? 5.5 * (s.devir ? s.devir / 1000 : 1) : 0, dt, 0.8)
      t.rotation.z += h * dt * Math.sign(Math.sin(z * 0.25) + 0.4)
      g.position.x = s.on ? Math.sin(z * 45) * 0.0008 : 0
      k(s.on && su, dt)
      const q = sn(s._yika),
        kal = s.on ? Math.max(1, 42 - Math.floor(q < 1e8 ? q / 60 : 4)) : 0,
        n = kal + ''
      if (n !== n0) {
        n0 = n
        x.ciz((c, w, b) => {
          c.fillStyle = '#0b1320'
          c.fillRect(0, 0, w, b)
          kal && yazi(c, '0:' + String(kal).padStart(2, '0'), 100, 42, 50, '#e2c08e', SERIF)
        })
      }
    }
  }
}
// Simüle kamera görüntüsü: panelde, kapı zilinde ve mobil uygulamada ortak
