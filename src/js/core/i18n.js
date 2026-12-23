// Dil sistemi: Türkçe metin HTML'de, İngilizcesi data-en özniteliğinde durur.
// JS tarafında metinler ['tr','en'] dizisi olarak yazılır ve T() ile okunur.
const oku = (k, v) => {
  try {
    return localStorage.getItem(k) ?? v
  } catch {
    return v
  }
}
const yaz = (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* özel gezinme */
  }
}
export const depo = { oku, yaz }
export let dil = oku('ozd-dil', 'tr') === 'en' ? 'en' : 'tr'
export const T = m => (Array.isArray(m) ? (m[dil === 'en' ? 1 : 0] ?? m[0]) : m)
const dinleyen = new Set()
export const dilDegisince = f => {
  dinleyen.add(f)
  return () => dinleyen.delete(f)
}
const OZ = ['placeholder', 'aria-label', 'alt', 'content', 'title']
// HTML'deki data-en yazılarını seçili dile göre yerleştirir. Türkçesi ilk değişimde saklanır
export function dilUygula(kok = document) {
  const en = dil === 'en'
  kok.querySelectorAll('[data-en]').forEach(e => {
    if (e.dataset.tr === undefined) e.dataset.tr = e.innerHTML
    e.innerHTML = en ? e.dataset.en : e.dataset.tr
  })
  for (const o of OZ)
    kok.querySelectorAll(`[data-en-${o}]`).forEach(e => {
      if (!e.hasAttribute(`data-tr-${o}`)) e.setAttribute(`data-tr-${o}`, e.getAttribute(o) ?? '')
      e.setAttribute(o, e.getAttribute(en ? `data-en-${o}` : `data-tr-${o}`))
    })
  document.documentElement.lang = dil
}
export function dilSec(d) {
  dil = d
  yaz('ozd-dil', d)
  dilUygula()
  dinleyen.forEach(f => f(d))
}
// İngilizcede sayıdan sonraki kelime tekse eksiz yazılır: adet(1, 'device') → 1 device, adet(3, 'device') → 3 devices
export const adet = (n, tek, cok = tek + 's') => `${n} ${+n === 1 ? tek : cok}`
export const sayi = (n, b = 0) =>
  new Intl.NumberFormat(dil === 'en' ? 'en-US' : 'tr-TR', {
    maximumFractionDigits: b,
    minimumFractionDigits: b
  }).format(n)
