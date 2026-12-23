// Tarayıcının içinde çalışır: bir bölümün katman listesini okur, Photoshop'un kuracağı bilgiye çevirir.
// Liste elle yazılır (sayfalar.mjs): [katman adı, türü, sayfadaki yeri, ek ayar]
// Türler: yazi, kutu, cizgi, ikon, gecis (renk geçişi), resim, cam (buzlu cam), zemin, nesne (akıllı nesne), grup
window.__oku = (kok, liste, ayar = {}) => {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const renkler = new Map()
  // Tarayıcının verdiği her renk yazımını { hex, op } biçimine çevirir
  const renk = s => {
    if (!s || s === 'transparent' || s === 'none') return null
    if (renkler.has(s)) return renkler.get(s)
    const m = s.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/)
    let r, g, b, a
    if (m) [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]
    else {
      cx.clearRect(0, 0, 1, 1)
      cx.fillStyle = s
      cx.fillRect(0, 0, 1, 1)
      ;[r, g, b, a] = cx.getImageData(0, 0, 1, 1).data
      a /= 255
    }
    const c =
      a < 0.004
        ? null
        : {
            hex: [r, g, b]
              .map(x => Math.round(x).toString(16).padStart(2, '0'))
              .join('')
              .toUpperCase(),
            op: Math.round(a * 1000) / 10
          }
    renkler.set(s, c)
    return c
  }
  const OX = 0,
    OY = ayar.ekran ? 0 : kok.getBoundingClientRect().top
  const yuv = n => Math.round(n * 100) / 100
  const kutu = e => {
    const b = e.getBoundingClientRect()
    return { x: yuv(b.left - OX), y: yuv(b.top - OY), w: yuv(b.width), h: yuv(b.height) }
  }
  const tam = b => {
    const x = Math.round(b.x),
      y = Math.round(b.y)
    return { ...b, x, y, w: Math.max(1, Math.round(b.x + b.w) - x), h: Math.max(1, Math.round(b.y + b.h) - y) }
  }
  window.__sira ??= 0
  const uyar = m => (window.__uyari ||= []).push(m)
  // --- SVG yolu → kübik eğriler ---
  function yayCoz(x1, y1, rx, ry, fi, buyuk, yon, x2, y2) {
    if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]]
    const s = Math.sin((fi * Math.PI) / 180),
      c = Math.cos((fi * Math.PI) / 180),
      dx = (x1 - x2) / 2,
      dy = (y1 - y2) / 2,
      a = c * dx + s * dy,
      b = -s * dx + c * dy
    rx = Math.abs(rx)
    ry = Math.abs(ry)
    const l = (a * a) / rx / rx + (b * b) / ry / ry
    if (l > 1) {
      rx *= Math.sqrt(l)
      ry *= Math.sqrt(l)
    }
    const k =
        (buyuk === yon ? -1 : 1) *
        Math.sqrt(
          Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))
        ),
      u = (k * rx * b) / ry,
      v = (-k * ry * a) / rx
    const mx = c * u - s * v + (x1 + x2) / 2,
      my = s * u + c * v + (y1 + y2) / 2,
      t1 = Math.atan2((b - v) / ry, (a - u) / rx)
    let d = Math.atan2((-b - v) / ry, (-a - u) / rx) - t1
    if (yon && d < 0) d += 2 * Math.PI
    if (!yon && d > 0) d -= 2 * Math.PI
    const n = Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-6) || 1,
      q = d / n,
      t = (4 / 3) * Math.tan(q / 4),
      o = [],
      P = (X, Y) => [c * X * rx - s * Y * ry + mx, s * X * rx + c * Y * ry + my]
    for (let i = 0; i < n; i++) {
      const A = t1 + i * q,
        B = A + q
      o.push([
        ...P(Math.cos(A) - t * Math.sin(A), Math.sin(A) + t * Math.cos(A)),
        ...P(Math.cos(B) + t * Math.sin(B), Math.sin(B) - t * Math.cos(B)),
        ...P(Math.cos(B), Math.sin(B))
      ])
    }
    return o
  }
  function yolCoz(d) {
    const T = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e[-+]?\d+)?/gi) || [],
      cik = []
    let i = 0,
      k = '',
      x = 0,
      y = 0,
      sx = 0,
      sy = 0,
      px = 0,
      py = 0,
      alt = null,
      onceki = ''
    const N = () => +T[i++]
    // Yay bayrakları bitişik yazılabilir: "0 1" yerine "01"
    const bayrak = () => {
      const t = T[i]
      if (t.length > 1 && /^[01]/.test(t)) {
        T[i] = t.slice(1)
        return +t[0]
      }
      i++
      return +t
    }
    const nokta = (X, Y) => {
      alt.n.push({ x: X, y: Y })
      x = X
      y = Y
    }
    const egri = (a, b, c, e, X, Y) => {
      const s = alt.n[alt.n.length - 1]
      s.cx = a
      s.cy = b
      alt.n.push({ x: X, y: Y, gx: c, gy: e })
      px = c
      py = e
      x = X
      y = Y
    }
    while (i < T.length) {
      if (/[a-z]/i.test(T[i])) k = T[i++]
      const g = k === k.toLowerCase(),
        K = k.toUpperCase(),
        bx = g ? x : 0,
        by = g ? y : 0
      if (K === 'Z') {
        if (alt) {
          alt.kapali = true
          x = sx
          y = sy
          alt = null
        }
        onceki = K
        continue
      }
      if (K === 'M') {
        alt = { n: [], kapali: false }
        cik.push(alt)
        nokta(bx + N(), by + N())
        sx = x
        sy = y
        k = g ? 'l' : 'L'
        onceki = K
        continue
      }
      if (!alt) {
        alt = { n: [{ x, y }], kapali: false }
        cik.push(alt)
      }
      if (K === 'L') nokta(bx + N(), by + N())
      else if (K === 'H') nokta(bx + N(), y)
      else if (K === 'V') nokta(x, by + N())
      else if (K === 'C') egri(bx + N(), by + N(), bx + N(), by + N(), bx + N(), by + N())
      else if (K === 'S') {
        const v = /[CS]/.test(onceki),
          a = v ? 2 * x - px : x,
          b = v ? 2 * y - py : y
        egri(a, b, bx + N(), by + N(), bx + N(), by + N())
      } else if (K === 'Q' || K === 'T') {
        let a, b
        if (K === 'Q') {
          a = bx + N()
          b = by + N()
        } else {
          const v = /[QT]/.test(onceki)
          a = v ? 2 * x - alt.qx : x
          b = v ? 2 * y - alt.qy : y
        }
        const X = bx + N(),
          Y = by + N(),
          x0 = x,
          y0 = y
        egri(x0 + (2 / 3) * (a - x0), y0 + (2 / 3) * (b - y0), X + (2 / 3) * (a - X), Y + (2 / 3) * (b - Y), X, Y)
        alt.qx = a
        alt.qy = b
      } else if (K === 'A') {
        const rx = N(),
          ry = N(),
          f = N(),
          l = bayrak(),
          s = bayrak(),
          X = bx + N(),
          Y = by + N()
        for (const q of yayCoz(x, y, rx, ry, f, l, s, X, Y)) egri(...q)
      } else i++
      onceki = K
    }
    return cik
  }
  const elips = (a, b, r, q) => yolCoz(`M${a - r} ${b}A${r} ${q} 0 0 1 ${a + r} ${b}A${r} ${q} 0 0 1 ${a - r} ${b}Z`)
  function svgYollari(e) {
    const s = e.tagName.toLowerCase(),
      A = k => +e.getAttribute(k) || 0
    if (s === 'path') return yolCoz(e.getAttribute('d') || '')
    if (s === 'circle') return elips(A('cx'), A('cy'), A('r'), A('r'))
    if (s === 'ellipse') return elips(A('cx'), A('cy'), A('rx'), A('ry'))
    if (s === 'line')
      return [
        {
          kapali: false,
          n: [
            { x: A('x1'), y: A('y1') },
            { x: A('x2'), y: A('y2') }
          ]
        }
      ]
    if (s === 'rect') {
      const x = A('x'),
        y = A('y'),
        w = A('width'),
        h = A('height'),
        r = Math.min(A('rx'), w / 2, h / 2)
      return yolCoz(
        r
          ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
          : `M${x} ${y}H${x + w}V${y + h}H${x}Z`
      )
    }
    if (s === 'polyline' || s === 'polygon') {
      const p = (e.getAttribute('points') || '')
          .trim()
          .split(/[\s,]+/)
          .map(Number),
        n = []
      for (let i = 0; i < p.length; i += 2) n.push({ x: p[i], y: p[i + 1] })
      return [{ kapali: s === 'polygon', n }]
    }
    return []
  }
  // --- Yazı ---
  const FONT = cs => {
    const a = cs.fontFamily,
      w = +cs.fontWeight
    return a.includes('Marcellus')
      ? 'Marcellus-Regular'
      : a.includes('Cormorant')
        ? w < 450
          ? 'CormorantGaramond-Italic'
          : 'CormorantGaramond-MediumItalic'
        : w < 450
          ? 'Figtree-Regular'
          : w < 550
            ? 'Figtree-Medium'
            : 'Figtree-SemiBold'
  }
  const yukseklik = new Map()
  const cikis = cs => {
    const k = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    if (!yukseklik.has(k)) {
      cx.font = k
      yukseklik.set(k, cx.measureText('Hg').fontBoundingBoxAscent)
    }
    return yukseklik.get(k)
  }
  const kose = (cs, b) => {
    const f = k => cs[k].split(' ').map(v => (v.endsWith('%') ? null : parseFloat(v))),
      oran = (k, i) => {
        const v = cs[k].split(' '),
          t = v[i] ?? v[0]
        return t.endsWith('%') ? (parseFloat(t) / 100) * (i ? b.h : b.w) : parseFloat(t)
      }
    let q = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map(
      k => [oran(k, 0), oran(k, 1)]
    )
    const o = Math.min(
      1,
      b.w / (q[0][0] + q[1][0] || 1),
      b.w / (q[3][0] + q[2][0] || 1),
      b.h / (q[0][1] + q[3][1] || 1),
      b.h / (q[1][1] + q[2][1] || 1)
    )
    q = q.map(([x, y]) => [yuv(x * o), yuv(y * o)])
    return q
  }
  const ayir = s => {
    const o = []
    let d = 0,
      b = ''
    for (const c of s) {
      if (c === '(') d++
      if (c === ')') d--
      if (c === ',' && !d) {
        o.push(b.trim())
        b = ''
      } else b += c
    }
    if (b.trim()) o.push(b.trim())
    return o
  }
  function golge(cs) {
    if (cs.boxShadow === 'none') return null
    const o = []
    for (const s of ayir(cs.boxShadow)) {
      const ic = /\binset\b/.test(s),
        t = s.replace('inset', '').trim(),
        m = t.match(/^(.*?\)|#\w+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+(-?[\d.]+)px/)
      if (!m) continue
      const c = renk(m[1])
      if (c) o.push({ ic, renk: c.hex, op: c.op, dx: +m[2], dy: +m[3], bul: +m[4], yay: +m[5] })
    }
    return o.length ? o : null
  }
  function gecis(s) {
    const m = s.match(/^(repeating-)?(linear|radial)-gradient\((.*)\)$/s)
    if (!m || m[1]) return null
    const p = ayir(m[3])
    let aci = 180
    if (m[2] === 'linear' && /^(-?[\d.]+deg|to )/.test(p[0])) {
      const a = p.shift()
      aci = a.endsWith('deg')
        ? parseFloat(a)
        : ({
            'to top': 0,
            'to right': 90,
            'to bottom': 180,
            'to left': 270,
            'to bottom right': 135,
            'to bottom left': 225,
            'to top right': 45,
            'to top left': 315
          }[a] ?? 180)
    } else if (m[2] === 'radial' && !/^(rgb|#|color|okl)/.test(p[0])) p.shift()
    const d = p.map(q => {
      const k = q.match(/^(.*?)(?:\s+(-?[\d.]+)%)?(?:\s+(-?[\d.]+)%)?$/s),
        c = renk(k[1].trim()) || { hex: null, op: 0 }
      return { ...c, yer: k[2] === undefined ? null : +k[2] }
    })
    if (d.length < 2) return null
    if (d[0].yer === null) d[0].yer = 0
    if (d[d.length - 1].yer === null) d[d.length - 1].yer = 100
    for (let i = 1; i < d.length; i++)
      if (d[i].yer === null) {
        let j = i
        while (d[j].yer === null) j++
        for (let q = i; q < j; q++) d[q].yer = d[i - 1].yer + ((d[j].yer - d[i - 1].yer) * (q - i + 1)) / (j - i + 1)
      }
    d.forEach((x, i) => {
      if (!x.hex)
        x.hex = (
          d.slice(i).find(q => q.hex) ||
          d
            .slice(0, i)
            .reverse()
            .find(q => q.hex) || { hex: 'FFFFFF' }
        ).hex
    })
    return { tur: m[2], aci, d }
  }

  // --- Yardımcılar ---
  let DOLU = false
  const bul = (e, q) =>
    (q === '.' ? [e] : q[0] === '^' ? [...document.querySelectorAll(q.slice(1))] : [...e.querySelectorAll(q)]).filter(
      gorunur
    )
  const gorunur = e => {
    if (getComputedStyle(e).visibility === 'hidden') return false
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x)
      if (
        c.display === 'none' ||
        +c.opacity < 0.02 ||
        x.classList.contains('gizli') ||
        (x.parentElement?.tagName === 'DETAILS' && !x.parentElement.open && x.tagName !== 'SUMMARY')
      )
        return false
    }
    return true
  }
  const saydam = e => {
    if (DOLU) return 1
    let o = 1
    for (let x = e; x && x !== document.body; x = x.parentElement) o *= +getComputedStyle(x).opacity
    return o
  }
  const arka = e => {
    for (let x = e; x; x = x.parentElement) {
      const c = renk(getComputedStyle(x).backgroundColor)
      if (c && c.op > 98) return c.hex
    }
    return 'F3EAD9'
  }
  const kar = (a, b, o) =>
    [0, 2, 4]
      .map(i =>
        Math.round(parseInt(b.substr(i, 2), 16) + (parseInt(a.substr(i, 2), 16) - parseInt(b.substr(i, 2), 16)) * o)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
      .toUpperCase()
  const bosluk = cs => {
    cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    return cx.measureText(' ').width
  }
  const HEPSI0 = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0]
  ]

  // Bir öğedeki bütün yazılar tek yazı katmanı olur: farklı yazı tipi, renk ve boy aynı katmanda durur
  function parcalar(e) {
    const o = [],
      y = document.createTreeWalker(e, NodeFilter.SHOW_TEXT),
      r = document.createRange()
    let n
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) {
      const cs = getComputedStyle(e),
        b = e.getBoundingClientRect(),
        v = e.tagName === 'SELECT' ? e.selectedOptions[0]?.text : e.value || e.placeholder
      if (!v) return o
      const c = renk((!e.value && e.placeholder ? getComputedStyle(e, '::placeholder') : cs).color),
        boy = parseFloat(cs.fontSize),
        x = b.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)
      cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      return [
        {
          x0: x - OX,
          x1: x + cx.measureText(v).width - OX,
          y:
            (e.tagName === 'TEXTAREA'
              ? b.top + parseFloat(cs.paddingTop) + parseFloat(cs.lineHeight) / 2
              : b.top + b.height / 2) +
            boy * 0.35 -
            OY,
          m: v,
          font: FONT(cs),
          boy,
          iz: 0,
          renk: c.hex,
          op: (c.op / 100) * saydam(e),
          hiza: 'left',
          cs,
          dugum: e
        }
      ]
    }
    while ((n = y.nextNode())) {
      const u = n.parentElement
      if (!n.data.trim() || !gorunur(u) || u.closest('svg,script,style,option')) continue
      const cs = getComputedStyle(u),
        c = renk(cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color ? cs.webkitTextFillColor : cs.color)
      if (!c) continue
      const boy = parseFloat(cs.fontSize),
        h = u.offsetWidth ? u.getBoundingClientRect().width / u.offsetWidth || 1 : 1,
        ol = Math.abs(h - 1) < 0.04 ? 1 : h,
        sat = []
      let s = null
      for (let i = 0; i < n.data.length; i++) {
        r.setStart(n, i)
        r.setEnd(n, i + 1)
        const b = r.getClientRects()
        if (!b.length) continue
        const k = b[b.length - 1],
          bos = /\s/.test(n.data[i])
        if (!k.height) continue
        if (!s || Math.abs(k.top - s.ust) > k.height * 0.5) {
          if (bos) continue
          s = { ust: k.top, sol: k.left, sag: k.right, m: '' }
          sat.push(s)
        }
        s.m += bos ? ' ' : n.data[i]
        if (!bos) s.sag = Math.max(s.sag, k.right)
      }
      const alt = !!u.closest('.cizgi-link') || cs.textDecorationLine.includes('underline')
      for (const x of sat) {
        let m = x.m.replace(/\s+/g, ' ').trim()
        if (!m) continue
        if (cs.textTransform === 'uppercase') m = m.toLocaleUpperCase('tr')
        x.uc = x.sag
        // Sitede eş genişlikte dizilen rakamlar Photoshop'ta normal genişliktedir; yazı hizasına göre yerine oturur
        if (cs.fontVariantNumeric.includes('tabular')) {
          cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
          const w = cx.measureText(m).width * ol + m.length * (parseFloat(cs.letterSpacing) || 0),
            f = x.sag - x.sol - w
          if (/center/.test(cs.textAlign)) {
            x.sol += f / 2
            x.sag -= f / 2
          } else if (/right|end/.test(cs.textAlign)) x.sol += f
          else x.sag -= f
        }
        o.push({
          x0: x.sol - OX,
          x1: x.sag - OX,
          x1g: x.uc - OX,
          y: x.ust + cikis(cs) * ol - OY,
          m,
          font: FONT(cs),
          boy: boy * ol,
          iz: Math.round(((parseFloat(cs.letterSpacing) || 0) / boy) * 1000),
          renk: c.hex,
          op: (c.op / 100) * saydam(u),
          hiza: cs.textAlign,
          cs,
          ol,
          dugum: n,
          alt
        })
      }
    }
    return o
  }
  // Satırın sağına dayanan sayılar (5,2 kW gibi) sağdan hizalanır
  function sagda(e, S) {
    if (S.length !== 1 || !S[0].p.some(p => p.cs.fontVariantNumeric.includes('tabular'))) return false
    const u = e.parentElement,
      b = u.getBoundingClientRect(),
      c = getComputedStyle(u)
    return (
      Math.abs(b.right - parseFloat(c.paddingRight) - OX - S[0].sag) < 1.5 &&
      S[0].x0 - (b.left + parseFloat(c.paddingLeft) - OX) > 8
    )
  }
  function yazi(els, ad, ek) {
    const P = els.flatMap(parcalar)
    if (!P.length) return null
    const S = []
    for (const p of P.sort((a, b) => a.y - b.y)) {
      const s = S.find(
        s =>
          Math.abs(s.y - p.y) < 0.36 * Math.min(p.boy, s.p[0].boy) && !s.p.some(q => q.x0 < p.x1 - 1 && p.x0 < q.x1 - 1)
      )
      if (s) s.p.push(p)
      else S.push({ y: p.y, p: [p] })
    }
    S.forEach(s => {
      s.p.sort((a, b) => a.x0 - b.x0)
      s.y = s.p.reduce((a, b) => (b.boy > a.boy ? b : a)).y
      s.x0 = s.p[0].x0
      s.x1 = Math.max(...s.p.map(q => q.x1))
      s.sag = Math.max(...s.p.map(q => q.x1g ?? q.x1))
    })
    const yay = f => Math.max(...S.map(f)) - Math.min(...S.map(f)),
      H = P[0].hiza,
      orta = s => (s.x0 + s.x1) / 2,
      hiza =
        ek.hiza ||
        (H === 'center' && yay(orta) < 4
          ? 'orta'
          : ((H === 'right' || H === 'end') && yay(s => s.sag) < 4) || sagda(els[0], S)
            ? 'sag'
            : yay(s => s.x0) < 3
              ? 'sol'
              : S.length > 1 && yay(s => s.sag) < 2
                ? 'sag'
                : S.length > 1 && yay(orta) < 2
                  ? 'orta'
                  : 'sol')
    const X =
        hiza === 'orta'
          ? S.reduce((a, s) => a + orta(s), 0) / S.length
          : hiza === 'sag'
            ? Math.max(...S.map(s => s.sag))
            : Math.min(...S.map(s => s.x0)),
      ust = Math.max(...P.map(p => p.op)),
      Z = arka(els[0])
    let m = ''
    const a = []
    // Aradaki boşluk tek bir boşluk karakterinin izleme değeriyle tam ölçüsünde verilir
    const ekle = (t, p, sat, iz, y) => {
      const s = {
        b: m.length,
        font: p.font,
        boy: yuv(p.boy),
        sat: yuv(sat),
        iz: Math.round(iz),
        renk: p.op < ust - 0.02 ? kar(p.renk, Z, p.op / ust) : p.renk,
        kay: Math.abs(y - p.y) > 0.4 ? yuv(y - p.y) : 0,
        alt: !!p.alt && !!t.trim()
      }
      m += t
      s.s = m.length
      const o = a[a.length - 1]
      if (o && ['font', 'boy', 'sat', 'iz', 'renk', 'kay', 'alt'].every(k => o[k] === s[k])) o.s = s.s
      else a.push(s)
    }
    S.forEach((s, i) => {
      const sat = i ? s.y - S[i - 1].y : S[1]?.y - s.y || s.p[0].boy * 1.2,
        ara = (g, p) => {
          const k = Math.ceil(g / p.boy / 9)
          ekle(' '.repeat(k), p, sat, Math.max(-900, ((g / k - bosluk(p.cs) * (p.ol || 1)) / p.boy) * 1000), s.y)
        }
      if (i) {
        const o = S[i - 1].p,
          soft = o[o.length - 1].dugum === s.p[0].dugum
        m += soft ? '\x03' : '\r'
        a[a.length - 1].s = m.length
      }
      if (hiza === 'sol' && s.x0 - X > 1.2) ara(s.x0 - X, s.p[0])
      s.p.forEach((p, j) => {
        const o = s.p[j - 1],
          yakin = o && p.x0 - (o.x1g ?? o.x1) < p.boy,
          g = o ? p.x0 - (yakin ? (o.x1g ?? o.x1) : o.x1) : 0
        if (g > 0.6) ara(g, o.boy < p.boy ? o : p)
        ekle(p.m, p, sat, p.iz, s.y)
      })
    })
    const cs = P[0].cs,
      ts =
        cs.textShadow !== 'none'
          ? ayir(cs.textShadow)
              .map(t => t.match(/^(.*?\)|#\w+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/))
              .filter(Boolean)
              .map(t => ({ c: renk(t[1]), dx: +t[2], dy: +t[3], bul: +t[4], yay: 0 }))
              .filter(t => t.c)
              .map(({ c, ...t }) => ({ ...t, renk: c.hex, op: c.op }))
          : []
    return { t: 'y', ad, m, a, x: yuv(X), y: yuv(S[0].y), hiza, op: ust * 100, ...(ts.length ? { golge: ts } : {}) }
  }

  // --- Kutular ---
  function yuz(e, sahte) {
    if (!sahte) {
      const cs = getComputedStyle(e),
        k = tam(kutu(e))
      return { cs, k, op: saydam(e) }
    }
    const cs = getComputedStyle(e, sahte),
      w = parseFloat(cs.width),
      h = parseFloat(cs.height),
      p = e.getBoundingClientRect(),
      ec = getComputedStyle(e),
      m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform),
      tr =
        cs.translate === 'none'
          ? [0, 0]
          : cs.translate
              .split(' ')
              .map((v, i) => (v.endsWith('%') ? (parseFloat(v) / 100) * (i ? h : w) : parseFloat(v))),
      W = w * m.a
    return {
      cs,
      op: saydam(e) * +cs.opacity,
      k: tam({
        x: yuv(
          p.left +
            parseFloat(ec.borderLeftWidth) +
            parseFloat(cs.left) +
            m.e +
            (tr[0] || 0) +
            ((w - W) * parseFloat(cs.transformOrigin)) / w -
            OX
        ),
        y: yuv(p.top + parseFloat(ec.borderTopWidth) + parseFloat(cs.top) + m.f + (tr[1] || 0) - OY),
        w: W,
        h
      })
    }
  }
  const gorunum = (cs, op) => {
    const z = renk(cs.backgroundColor),
      g = golge(cs),
      w = parseFloat(cs.borderTopWidth),
      kr =
        cs.borderTopStyle !== 'none' &&
        w > 0 &&
        cs.borderTopWidth === cs.borderBottomWidth &&
        cs.borderLeftWidth === cs.borderTopWidth
          ? renk(cs.borderTopColor)
          : null,
      c = g?.find(x => !x.bul && !x.dx && !x.dy && x.yay > 0)
    return {
      renk: z?.hex || null,
      op: op * (z ? z.op : 100),
      kenar: kr ? { w, renk: kr.hex, op: kr.op } : c ? { w: c.yay, renk: c.renk, op: c.op } : null,
      golge: g?.filter(x => !x.ic && (x.bul || x.dy))
    }
  }
  const dikYol = (k, q) => {
    const K = 0.5523,
      [a, b, c, d] = q.map(v => v[0]),
      X = k.x + k.w,
      Y = k.y + k.h
    return yolCoz(
      `M${k.x + a} ${k.y}H${X - b}` +
        (b ? `C${X - b + b * K} ${k.y} ${X} ${k.y + b - b * K} ${X} ${k.y + b}` : '') +
        `V${Y - c}` +
        (c ? `C${X} ${Y - c + c * K} ${X - c + c * K} ${Y} ${X - c} ${Y}` : '') +
        `H${k.x + d}` +
        (d ? `C${k.x + d - d * K} ${Y} ${k.x} ${Y - d + d * K} ${k.x} ${Y - d}` : '') +
        `V${k.y + a}` +
        (a ? `C${k.x} ${k.y + a - a * K} ${k.x + a - a * K} ${k.y} ${k.x + a} ${k.y}` : '') +
        'Z'
    ).map(p => ({
      k: true,
      o: 0,
      n: p.n.map(n =>
        [n.x, n.y, n.gx ?? null, n.gy ?? null, n.cx ?? null, n.cy ?? null].map(v => (v === null ? v : yuv(v)))
      )
    }))
  }
  // Aynı görünümdeki kutular tek şekil katmanında birleşir
  function kutular(els, ad, ek) {
    const L = els
      .map(e => {
        const { cs, k, op } = yuz(e, ek.sahte),
          g = cs.backgroundImage.includes('gradient') && ayir(cs.backgroundImage).map(gecis).find(Boolean),
          v = gorunum(cs, op)
        // Yarı saydam kenar çizgisi dolgunun üstündeki rengine çevrilir (Photoshop şekil çizgisinde saydamlık yok)
        if (v.renk && v.kenar?.op < 99.6)
          v.kenar = { ...v.kenar, renk: kar(v.kenar.renk, v.renk, Math.min(1, v.kenar.op / v.op)), op: 100 }
        return { k, q: kose(cs, k), g, ...v, opak: op * 100 }
      })
      .filter(x => x.k.w > 0.5 && x.k.h > 0.5)
    if (!L.length) return null
    const [i] = L
    if (ek.renk) i.renk = ek.renk
    if (ek.renkten) {
      i.renk = renk(getComputedStyle(els[0], ek.renkten).backgroundColor).hex
      i.op = 100
      i.kenar = null
    }
    if (ek.odak) {
      const c = getComputedStyle(els[0]),
        w = parseFloat(c.outlineWidth),
        o = parseFloat(c.outlineOffset) + w
      return {
        t: 'r',
        ad,
        x: i.k.x - o,
        y: i.k.y - o,
        w: i.k.w + 2 * o,
        h: i.k.h + 2 * o,
        q: i.q.map(v => v.map(a => a + o)),
        renk: null,
        op: 100,
        kenar: { w, renk: renk(c.outlineColor).hex, op: 100 }
      }
    }
    if (L.length === 1) {
      if (!i.renk && i.g)
        return { t: 'd', ad, ...i.k, q: i.q, op: i.opak, ...i.g, ...(i.golge?.length ? { golge: i.golge } : {}) }
      return {
        t: 'r',
        ad,
        ...i.k,
        q: i.q,
        renk: i.renk,
        op: i.renk ? i.op : (i.kenar?.op ?? 100),
        ...(i.kenar ? { kenar: { ...i.kenar, op: 100 } } : {}),
        ...(i.golge?.length && i.renk ? { golge: i.golge } : {})
      }
    }
    if (L.some(x => x.renk !== i.renk)) uyar(`${ad}: renkler farklı`)
    const y = i.kenar && !i.renk ? i.kenar.w / 2 : 0
    return {
      t: 'p',
      ad,
      yol: L.flatMap(x => dikYol({ x: x.k.x + y, y: x.k.y + y, w: x.k.w - 2 * y, h: x.k.h - 2 * y }, x.q)),
      ...(i.renk ? { dolgu: i.renk } : {}),
      ...(i.kenar ? { cizgi: i.kenar.renk, kal: i.kenar.w } : {}),
      op: i.renk ? i.op : (i.kenar?.op ?? 100),
      ...(i.golge?.length ? { golge: i.golge } : {})
    }
  }
  // Öğelerin kenar çizgileri tek şekil katmanı
  function cizgiler(els, ad) {
    const L = []
    let r = null
    for (const e of els) {
      const { cs, k, op } = yuz(e)
      ;[
        ['Top', k.x, k.y, k.w, 0],
        ['Bottom', k.x, k.y + k.h, k.w, 0],
        ['Left', k.x, k.y, 0, k.h],
        ['Right', k.x + k.w, k.y, 0, k.h]
      ].forEach(([n, x, y, w, h], i) => {
        const b = parseFloat(cs[`border${n}Width`]),
          c = renk(cs[`border${n}Color`])
        if (!b || !c || cs[`border${n}Style`] === 'none') return
        r ||= { hex: c.hex, op: c.op * op }
        L.push({ x: i === 3 ? x - b : x, y: i === 1 ? y - b : y, w: w || b, h: h || b })
      })
    }
    if (!L.length) return null
    const T = [
      ...new Map(
        L.map(k => [Math.round(k.x) + ',' + Math.round(k.y) + ',' + Math.round(k.w) + ',' + Math.round(k.h), k])
      ).values()
    ]
    return T.length === 1
      ? { t: 'r', ad, ...T[0], q: HEPSI0, renk: r.hex, op: r.op }
      : { t: 'p', ad, yol: T.flatMap(k => dikYol(k, HEPSI0)), dolgu: r.hex, op: r.op }
  }
  // CSS ile çizilen iki küçük işaret de ikon olarak alınır: açılır kutunun oku ve doğru alanın tiki
  function cssIkon(e) {
    const o = [],
      b = e.getBoundingClientRect(),
      ekle = (r, N) =>
        o.push({
          dolgu: renk(r).hex,
          op: 100,
          yol: [{ k: true, o: 0, n: N.map(([x, y]) => [yuv(x - OX), yuv(y - OY), null, null, null, null]) }]
        })
    if (e.matches('select')) {
      const c = getComputedStyle(e),
        r = parseFloat(getComputedStyle(document.documentElement).fontSize),
        k = parseFloat(c.borderLeftWidth),
        s = 0.36 * r,
        x = b.right - k - s,
        y = b.top + k + (b.height - 2 * k - s) * 0.55
      ekle(c.color, [
        [x - 1.55 * r, y],
        [x - 1.2 * r + s, y],
        [x - 1.375 * r + s / 2, y + s]
      ])
    }
    const c = getComputedStyle(e, '::after'),
      p = c.content !== 'none' && c.clipPath.match(/^polygon\((.+)\)$/)
    if (p)
      ekle(
        c.backgroundColor,
        p[1].split(',').map(q => {
          const [x, y] = q.trim().split(' ').map(parseFloat)
          return [
            b.left + parseFloat(c.left) + (parseFloat(c.width) * x) / 100,
            b.top + parseFloat(c.top) + (parseFloat(c.height) * y) / 100
          ]
        })
      )
    return o
  }
  // İkonlar: bir satırdaki bütün çizimler tek SVG dosyasında durur; renk ve kalınlık değiştikçe yeni stil açılır
  function ikonlar(els, ad) {
    const L = els.flatMap(cssIkon)
    const SEKIL = 'path,circle,ellipse,line,rect,polyline,polygon'
    for (const e of els)
      for (const q of e.matches(SEKIL)
        ? [e]
        : e.ownerSVGElement || e.matches('svg')
          ? e.querySelectorAll(SEKIL)
          : [...e.querySelectorAll('svg')].flatMap(s => [...s.querySelectorAll(SEKIL)])) {
        if (q.closest('defs,clipPath,mask') || !gorunur(q)) continue
        const cs = getComputedStyle(q),
          ci = cs.stroke !== 'none' ? renk(cs.stroke) : null,
          d = cs.fill !== 'none' && !cs.fill.startsWith('url') ? renk(cs.fill) : null,
          m = q.getScreenCTM()
        if ((!ci && !d) || !m) continue
        const F = (x, y) => [yuv(m.a * x + m.c * y + m.e - OX), yuv(m.b * x + m.d * y + m.f - OY)],
          o = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)),
          yol = svgYollari(q)
            .filter(a => a.n.length > 1)
            .map((a, i) => ({
              k: a.kapali,
              o: i ? 1 : 0,
              n: a.n.map(n => [
                ...F(n.x, n.y),
                ...(n.gx === undefined ? [null, null] : F(n.gx, n.gy)),
                ...(n.cx === undefined ? [null, null] : F(n.cx, n.cy))
              ])
            }))
        if (!yol.length) continue
        const n = {
            cizgi: ci?.hex,
            kal: ci ? yuv(parseFloat(cs.strokeWidth) * (cs.vectorEffect === 'non-scaling-stroke' ? 1 : o)) : undefined,
            dolgu: d?.hex,
            op: Math.round(saydam(q) * (ci || d).op)
          },
          v = L[L.length - 1]
        if (v && ['cizgi', 'dolgu', 'op'].every(k => v[k] === n[k]) && Math.abs((v.kal || 0) - (n.kal || 0)) < 0.05)
          v.yol.push(...yol)
        else L.push({ ...n, yol })
      }
    if (L.length < 2) return L.map(n => ({ t: 'p', ad, ikon: true, ...n }))
    return [
      {
        t: 'p',
        ad,
        ikon: true,
        op: 100,
        stil: L.map(({ cizgi, kal, dolgu, op }) => ({ cizgi, kal, dolgu, op })),
        yol: L.flatMap((n, s) => n.yol.map(a => ({ ...a, s })))
      }
    ]
  }
  // Görüntü olarak alınacak öğe: köşesi yuvarlaksa katmana vektör maske konur
  function resim(e, ad, ek, cam) {
    const yk = ++window.__sira,
      k = kutu(e),
      cs = getComputedStyle(e)
    e.setAttribute(cam ? 'data-cam' : 'data-yk', yk)
    ;(ek.haric ? bul(e, ek.haric) : []).forEach(x => x.setAttribute('data-haric', yk))
    const on = getComputedStyle(e, '::before'),
      cs2 =
        cam && on.content !== 'none' && parseFloat(on.borderTopLeftRadius) > parseFloat(cs.borderTopLeftRadius)
          ? on
          : cs
    let q = kose(cs2, tam(k)),
      m = tam(k)
    for (let x = e.parentElement; x && x !== kok.parentElement && q.every(v => !v[0]); x = x.parentElement) {
      const c = getComputedStyle(x),
        b = tam(kutu(x)),
        r = kose(c, b)
      if (
        c.overflow !== 'visible' &&
        r.some(v => v[0]) &&
        b.x >= m.x - 2 &&
        b.y >= m.y - 2 &&
        b.x + b.w <= m.x + m.w + 2 &&
        b.y + b.h <= m.y + m.h + 2
      ) {
        q = r
        m = b
      }
    }
    const g = golge(cs2)?.filter(x => !x.ic && (x.bul || x.dy))
    return {
      t: 'i',
      ad,
      ...k,
      yk,
      cam: !!cam,
      dx: 0,
      dy: 0,
      op: cam ? 100 : saydam(e) * 100,
      ...(q.some(v => v[0] > 1) && !ek.duz ? { maske: { ...m, q } } : {}),
      ...(g?.length ? { golge: g } : {}),
      ...(ek.css ? { css: ek.css } : {}),
      ...(ek.duz ? { duz: true } : {}),
      ...(ek.tasan ? { tasan: ek.tasan } : {})
    }
  }

  // --- Liste ---
  const adYap = (f, e, i) => (typeof f === 'string' && f.includes('=>') ? eval(f)(e, i) : f)
  function katman([ad, tur, yer = '.', ek = {}], e) {
    if (ek.her) {
      const { her, ...kalan } = ek,
        L = bul(e, yer).filter(x => saydam(x) > 0.15 || ek.dolu)
      if (!L.length && !ek.istege) uyar(`${ad}: yok (${yer})`)
      return L.flatMap((x, i) => katman([adYap(her, x, i), tur, '.', kalan], x) || [])
    }
    if (tur === 'grup') {
      const k = bul(e, yer)[0] || e
      return {
        t: 'g',
        ad,
        c: katmanlar(k, ek.ic),
        ...(ek.durum ? { durum: ek.durum } : {}),
        ...(ek.gizli ? { gizli: true } : {})
      }
    }
    const els = bul(e, yer)
    if (!els.length) {
      if (!ek.istege) uyar(`${ad}: yok (${yer})`)
      return null
    }
    const once = DOLU
    DOLU = once || !!ek.dolu
    if (ek.sinif) els[0].classList.add(ek.sinif)
    let n
    if (tur === 'yazi') n = yazi(els, ad, ek)
    else if (tur === 'kutu') n = kutular(els, ad, ek)
    else if (tur === 'cizgi') n = cizgiler(els, ad)
    else if (tur === 'ikon') n = ikonlar(els, ad)
    else if (tur === 'resim' || tur === 'cam') n = resim(els[0], ad, ek, tur === 'cam')
    else if (tur === 'gecis') {
      const { cs, k: k0, op } = yuz(els[0], ek.sahte),
        k = ek.ekran ? tam({ x: -OX, y: 0, w: innerWidth, h: innerHeight }) : k0
      n = ayir(cs.backgroundImage)
        .map(gecis)
        .filter(Boolean)
        .reverse()
        .map((g, i) => ({
          t: 'd',
          ad: ek.adlar?.[i] ?? ad,
          ...k,
          q: ek.ekran ? HEPSI0 : kose(cs, k),
          op: op * 100,
          ...g,
          ...ek.ayar
        }))
      if (!n.length) n = null
      else if (!ek.sahte && renk(cs.backgroundColor))
        n.unshift({ t: 'r', ad: 'renk', ...k, q: HEPSI0, renk: renk(cs.backgroundColor).hex, op: 100 })
    } else if (tur === 'zemin') {
      const k = tam(kutu(els[0]))
      n = {
        t: 'r',
        ad,
        x: ayar.gen ? 0 : k.x,
        y: k.y - (ek.ust || 0),
        w: ayar.gen || k.w,
        h: (ek.boy || k.h) + (ek.ust || 0) + (ek.alt || 0),
        q: HEPSI0,
        renk: ek.renk || arka(els[0]),
        op: 100
      }
      if (ayar.ekran) {
        n.h = Math.min(innerHeight, n.y + n.h) - Math.max(0, n.y)
        n.y = Math.max(0, n.y)
      }
    } else if (tur === 'solma') {
      // Sağa doğru zemin rengine karışan şerit
      const k = tam(kutu(els[0])),
        x = Math.round(k.x + k.w * ek.bas),
        z = arka(els[0])
      n = {
        t: 'd',
        ad,
        x,
        y: k.y,
        w: k.x + k.w - x,
        h: k.h,
        q: HEPSI0,
        op: 100,
        tur: 'linear',
        aci: 90,
        d: [
          { hex: z, op: 0, yer: 0 },
          { hex: z, op: 100, yer: 100 }
        ]
      }
    } else if (tur === 'nesne') {
      const T = ek.tasan || 0,
        k0 = tam(kutu(els[0])),
        k = { x: k0.x - T, y: k0.y - T, w: k0.w + 2 * T, h: k0.h + 2 * T },
        g = golge(getComputedStyle(els[0]))?.filter(x => !x.ic && x.bul > 1)
      n = {
        t: 's',
        ad,
        anahtar: (ek.anahtar ? adYap(ek.anahtar, els[0]) : ad) + `-${k.w}x${k.h}`,
        ...k,
        op: saydam(els[0]) * 100,
        ...(g?.length && !ek.golgesiz ? { golge: g } : {})
      }
      DOLU ||= n.op < 98
      n.c = katmanlar(
        els[0],
        ek.ic || [
          ['Yazi', 'yazi'],
          ['Ikon', 'ikon', '.', { istege: true }],
          ['Zemin', 'kutu']
        ]
      )
      n.c.forEach(q => {
        delete q.golge
      })
    }
    DOLU = once
    if (ek.sinif) els[0].classList.remove(ek.sinif)
    for (const q of [].concat(n || [])) {
      if (ek.durum) q.durum = ek.durum
      if (ek.gizli) q.gizli = true
    }
    return n
  }
  // Panelde üstteki katman listede de üsttedir; Photoshop alttan üste kurar
  function katmanlar(e, L) {
    return L.flatMap(k => katman(k, e) || [])
      .filter(n => n.t !== 'g' || n.c.length)
      .reverse()
  }
  document.querySelectorAll('[data-kok]').forEach(e => e.removeAttribute('data-kok'))
  kok.setAttribute('data-kok', ayar.ekran ? 'ekran' : '')
  return katmanlar(kok, liste)
}
