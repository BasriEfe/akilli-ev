// Hafif SVG grafikler: yığılmış alan, yığılmış sütun, yatay çubuk ve canlı çizgi. İpucu ve tablo görünümü dahildir.
import { T, sayi, dilDegisince } from '../core/i18n.js'
const NS = 'http://www.w3.org/2000/svg'
const guzel = m => {
  const u = 10 ** Math.floor(Math.log10(m)),
    k = m / u
  return [1, 1.2, 1.6, 2, 2.4, 3.2, 4, 6, 8, 10].find(x => x >= k - 1e-9) * u
}
const lejant = s => `<ul class="g-lejant">${s.map(x => `<li style="--r:var(${x.renk})">${T(x.ad)}</li>`).join('')}</ul>`
const tablo = (baslik, et, s, b, on) =>
  `<details class="g-tablo"><summary>${T(['Tablo olarak gör', 'View as table'])}</summary><div tabindex="0" role="region" aria-label="${baslik}"><table><thead><tr><th scope="col"></th>${s.map(x => `<th scope="col">${T(x.ad)}</th>`).join('')}</tr></thead><tbody>${et.map((e, i) => `<tr><th scope="row">${T(e)}</th>${s.map(x => `<td>${sayi(x.v[i], on)} ${b}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
// tip: 'alan' ya da 'sutun'. veri(): { et: etiketler, seri: [{ad, renk, v}] }
export function yigin(kok, { tip = 'alan', veri, birim, ondalik = 0, baslik, her = 1 }) {
  let son = '',
    secili = -1
  // Grafiği SVG olarak çizer
  function ciz() {
    const { et, seri } = veri(),
      acik = kok.querySelector('details')?.open,
      W = Math.max(260, kok.clientWidth),
      H = Math.round(Math.min(380, Math.max(230, W * 0.42))),
      sol = 42,
      alt = 30,
      ust = 14,
      sag = 8
    const n = et.length,
      w = W - sol - sag,
      h = H - alt - ust,
      top = et.map((_, i) => seri.reduce((t, s) => t + s.v[i], 0)),
      en = guzel(Math.max(...top) * 1.02),
      adim = tip === 'alan' ? w / (n - 1) : w / n
    const X = i => sol + (tip === 'alan' ? i * adim : (i + 0.5) * adim),
      Y = v => ust + h - (v / en) * h
    let g = ''
    for (let i = 0; i <= 4; i++) {
      const v = (en * i) / 4
      g += `<line x1="${sol}" x2="${W - sag}" y1="${Y(v)}" y2="${Y(v)}" class="g-cizgi${i ? '' : ' taban'}"/><text x="${sol - 8}" y="${Y(v) + 4}" text-anchor="end">${sayi(v, en < 4 ? 1 : 0)}</text>`
    }
    const kac = Math.max(her, Math.ceil(46 / adim))
    et.forEach((e, i) => {
      if (i % kac === 0) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${T(e)}</text>`
    })
    const taban = new Array(n).fill(0)
    seri.forEach((s, k) => {
      if (tip === 'alan') {
        const u = s.v.map((v, i) => [X(i), Y(taban[i] + v)]),
          a = taban.map((v, i) => [X(i), Y(v)]).reverse(),
          yol = p =>
            p
              .map((q, i) => {
                if (!i) return `${q[0].toFixed(1)} ${q[1].toFixed(1)}`
                const o = p[i - 1],
                  m = (o[0] + q[0]) / 2
                return `C${m.toFixed(1)} ${o[1].toFixed(1)} ${m.toFixed(1)} ${q[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`
              })
              .join('')
        g += `<path d="M${yol(u)}L${yol(a)}Z" style="fill:var(${s.renk})" class="g-alan"/>`
      } else {
        const b = Math.min(34, adim * 0.62)
        s.v.forEach((v, i) => {
          const y0 = Y(taban[i]),
            y1 = Y(taban[i] + v),
            son = k === seri.length - 1,
            r = son ? Math.min(4, b / 2) : 0,
            yy = y1 + (son ? 0 : 2),
            x = X(i) - b / 2
          if (y0 - yy > 0.5)
            g += `<path d="M${x} ${y0}V${yy + r}q0 ${-r} ${r} ${-r}H${x + b - r}q${r} 0 ${r} ${r}V${y0}Z" style="fill:var(${s.renk});--i:${i}" class="g-sutun"/>`
        })
      }
      s.v.forEach((v, i) => (taban[i] += v))
    })
    const html = `${lejant(seri)}<div class="g-kap"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T(baslik)}" tabindex="0">${g}<line class="g-imlec" y1="${ust}" y2="${ust + h}" x1="-9" x2="-9"/></svg><div class="g-ipucu" hidden></div></div>${tablo(T(baslik), et, seri, birim, ondalik)}`
    if (html === son) return
    son = html
    kok.innerHTML = html
    if (acik) kok.querySelector('details').open = true
    const svg = kok.querySelector('svg'),
      im = kok.querySelector('.g-imlec'),
      ip = kok.querySelector('.g-ipucu')
    const goster = i => {
      secili = i = Math.max(0, Math.min(n - 1, i))
      const x = X(i)
      im.setAttribute('x1', x)
      im.setAttribute('x2', x)
      ip.hidden = false
      ip.innerHTML = `<b>${T(et[i])}</b><dl>${[...seri]
        .reverse()
        .map(s => `<div style="--r:var(${s.renk})"><dt>${T(s.ad)}</dt><dd>${sayi(s.v[i], ondalik)}</dd></div>`)
        .join(
          ''
        )}<div class="g-top"><dt>${T(['Toplam', 'Total'])}</dt><dd>${sayi(top[i], ondalik)} ${birim}</dd></div></dl>`
      const gen = ip.offsetWidth
      ip.style.left = Math.min(W - gen, Math.max(0, x + (x > W / 2 ? -gen - 14 : 14))) + 'px'
    }
    const gizle = () => {
      ip.hidden = true
      im.setAttribute('x1', -9)
      im.setAttribute('x2', -9)
      secili = -1
    }
    const yer = e => {
      const r = svg.getBoundingClientRect(),
        x = e.clientX - r.left
      goster(tip === 'alan' ? Math.round((x - sol) / adim) : Math.floor((x - sol) / adim))
    }
    svg.onpointermove = svg.onpointerdown = yer
    svg.onpointerleave = gizle
    svg.onblur = gizle
    svg.onkeydown = e => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (k) {
        e.preventDefault()
        goster(secili + k)
      }
    }
  }
  new ResizeObserver(() => ciz()).observe(kok)
  dilDegisince(() => {
    son = ''
    ciz()
  })
  return ciz
}
// Odalara göre yatay çubuk
export function cubuk(kok, { veri, birim, tikla }) {
  const ciz = () => {
    const l = veri(),
      en = Math.max(1, ...l.map(x => x.v))
    if (kok.children.length !== l.length || kok.dataset.dil !== document.documentElement.lang) {
      kok.dataset.dil = document.documentElement.lang
      kok.innerHTML = l
        .map(x => `<li><a href="${x.yol}"><span>${T(x.ad)}</span><b></b><i><u></u></i></a></li>`)
        .join('')
    }
    l.forEach((x, i) => {
      const e = kok.children[i]
      e.querySelector('b').textContent = `${sayi(x.v)} ${birim}`
      e.querySelector('u').style.width = ((x.v / en) * 100).toFixed(1) + '%'
    })
  }
  return ciz
}
// Canlı çizgi: son 60 saniyenin gücü. Yeni nokta geldikçe akar.
export function canli(kok, { deger, birim = 'W' }) {
  const N = 60
  let v = Array.from({ length: N + 1 }, () => deger() * (1 + (Math.random() - 0.5) * 0.03)),
    hedef = deger(),
    son = 0,
    gor = false
  kok.innerHTML = `<canvas role="img"></canvas>`
  const c = kok.firstChild,
    x = c.getContext('2d'),
    dpr = Math.min(2, devicePixelRatio)
  let en = 1
  const boy = () => {
    c.width = kok.clientWidth * dpr
    c.height = kok.clientHeight * dpr
  }
  new ResizeObserver(boy).observe(kok)
  boy()
  new IntersectionObserver(l => {
    gor = l.at(-1).isIntersecting
    if (gor) requestAnimationFrame(kare)
  }).observe(kok)
  let st = getComputedStyle(kok)
  // Canlı güç çizgisinin bir karesi: her saniye sona yeni bir değer eklenir
  function kare(t) {
    if (!gor || document.hidden) {
      setTimeout(() => gor && requestAnimationFrame(kare), 400)
      return
    }
    if (t - son > 1000) {
      son = t
      hedef = deger()
      v.shift()
      v.push(hedef * (1 + (Math.random() - 0.5) * 0.035) + Math.random() * 6)
      c.setAttribute(
        'aria-label',
        T([`Son bir dakikanın gücü, şu an ${sayi(hedef)} watt`, `Power over the last minute, now ${sayi(hedef)} watts`])
      )
    }
    const W = c.width,
      H = c.height,
      k = Math.min(1, (t - son) / 1000),
      sag = 62 * dpr
    en += (guzel(Math.max(...v) * 1.15) - en) * 0.12
    x.clearRect(0, 0, W, H)
    const renk = st.getPropertyValue('--g1'),
      yazi = st.getPropertyValue('--soluk'),
      cz = st.getPropertyValue('--cizgi')
    x.font = `${13 * dpr}px Figtree Variable, sans-serif`
    x.textAlign = 'right'
    x.textBaseline = 'middle'
    for (let i = 0; i < 5; i++) {
      const y = H - 8 * dpr - ((H - 24 * dpr) * i) / 4
      x.strokeStyle = cz
      x.lineWidth = dpr
      x.beginPath()
      x.moveTo(0, y)
      x.lineTo(W - sag, y)
      x.stroke()
      x.fillStyle = yazi
      x.fillText(`${sayi((en * i) / 4)} ${birim}`, W, y)
    }
    const ad = (W - sag) / (N - 1),
      Y = q => H - 8 * dpr - ((H - 24 * dpr) * q) / en
    x.save()
    x.beginPath()
    x.rect(0, 0, W - sag, H)
    x.clip()
    x.beginPath()
    v.forEach((q, i) => {
      const px = (i - k) * ad,
        py = Y(q)
      if (i) {
        const ox = (i - 1 - k) * ad,
          oy = Y(v[i - 1])
        x.bezierCurveTo((ox + px) / 2, oy, (ox + px) / 2, py, px, py)
      } else x.moveTo(px, py)
    })
    x.strokeStyle = renk
    x.lineWidth = 2.4 * dpr
    x.lineJoin = 'round'
    x.stroke()
    x.lineTo(W, H)
    x.lineTo(0, H)
    x.closePath()
    x.globalAlpha = 0.14
    x.fillStyle = renk
    x.fill()
    x.restore()
    requestAnimationFrame(kare)
  }
}
