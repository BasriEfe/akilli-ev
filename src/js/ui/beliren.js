// Kaydırınca beliren yazılar: metin kelimelere bölünür, alttan bulanık gelip netleşir
const az = matchMedia('(prefers-reduced-motion: reduce)').matches
// Yazıyı kelimelere böler
const bol = e => {
  let k = 0
  const gez = n => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        if (!c.textContent.trim()) continue
        const f = document.createDocumentFragment()
        c.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return
          if (/^\s+$/.test(p)) f.append(' ')
          else {
            const s = document.createElement('span')
            s.className = 'b-k'
            s.style.setProperty('--k', k++)
            s.textContent = p
            f.append(s)
          }
        })
        c.replaceWith(f)
      } else if (c.nodeType === 1 && !c.classList.contains('b-k')) gez(c)
    }
  }
  gez(e)
  e.classList.add('b-hazir')
  e._n = k
}
const goz = new IntersectionObserver(
  l =>
    l.forEach(x => {
      if (!x.isIntersecting && x.boundingClientRect.bottom > 0) return
      const e = x.target
      goz.unobserve(e)
      e.classList.add(e.hasAttribute('data-g') ? 'g-gor' : 'b-gor')
      if (e._n) setTimeout(() => e.classList.add('b-bitti'), Math.min(e._n, 34) * 34 + 1100)
    }),
  { rootMargin: '0px 0px -9% 0px', threshold: 0.05 }
)
// data-b ile işaretli yazıları ekrana girince gösterir
export function belirenler(kok = document) {
  kok.querySelectorAll('[data-b]').forEach(e => {
    const eski = e.classList.contains('b-gor')
    if (!e.querySelector('.b-k')) bol(e)
    if (az || eski) return e.classList.add('b-gor', 'b-bitti')
    goz.observe(e)
  })
  kok.querySelectorAll('[data-g]:not(.g-gor)').forEach((e, i) => goz.observe(e))
}
