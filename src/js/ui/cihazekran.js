// Cihaz ekranı arayüzü: solda 3D eşya, sağda kontroller (telefonda alt sayfa)
import { panelKur } from './panel.js'
import { durum, ayarla } from '../core/store.js'
import { CIHAZ } from '../core/devices.js'
import { cal } from './ses.js'
import { azHareket } from './kabuk.js'
let cs, temiz, onceki, acikId, geri
const k = () => document.getElementById('cihaz-ekran')
export const ekranAcik = () => !!acikId
// Cihazın 3D ekranını ve kontrol panelini açar
export async function cihazAc(id, { kaynak, kapaninca, kiyafet } = {}) {
  const e = k()
  if (!acikId) onceki = document.activeElement
  if (kapaninca) geri = kapaninca
  acikId = id
  e.hidden = false
  e.offsetWidth
  e.classList.add('var')
  document.documentElement.classList.add('cihazda')
  cal('ac')
  if (id === 'dolap') ayarla('dolap', { acik: true, secili: kiyafet ?? -1 })
  temiz?.()
  const ic = document.getElementById('ce-ic')
  temiz = panelKur(ic, id)
  document.getElementById('ce-panel').scrollTop = 0
  ic.querySelector('h2')?.focus({ preventScroll: true })
  // 3D kütüphanesi yalnızca ilk cihaz açılınca iner
  const { CihazSahne } = await import('../three/cihazsahne.js')
  if (acikId !== id) return
  cs ??= new CihazSahne(document.getElementById('ce-sahne'))
  cs.tikla = i => id === 'dolap' && ayarla('dolap', { secili: i === null || durum.dolap.secili === i ? -1 : i })
  await cs.ac(id, azHareket ? null : kaynak)
  const h = new URLSearchParams(location.hash.slice(1))
  h.set('oda', CIHAZ[id].oda)
  h.set('cihaz', id)
  history.replaceState(null, '', '#' + h)
}
// Cihaz ekranını kapatır, odağı geldiği yere verir
export function cihazKapat() {
  if (!acikId) return
  const id = acikId
  acikId = null
  k().classList.remove('var')
  document.documentElement.classList.remove('cihazda')
  cal('kapa')
  if (id === 'dolap') ayarla('dolap', { secili: -1 })
  setTimeout(() => {
    if (acikId) return
    k().hidden = true
    temiz?.()
    temiz = null
    cs?.kapat()
  }, 480)
  geri?.(id)
  onceki?.isConnected && onceki.focus({ preventScroll: true })
  const h = new URLSearchParams(location.hash.slice(1))
  h.delete('cihaz')
  history.replaceState(null, '', h.size ? '#' + h : location.pathname)
}
// Kapatma düğmesini ve klavye kısayollarını kurar
export function cihazEkranKur() {
  const e = k()
  document.getElementById('ce-kapat').onclick = cihazKapat
  e.addEventListener('keydown', x => {
    if (x.key === 'Escape') {
      x.stopPropagation()
      cihazKapat()
    }
    if (x.key === 'Tab') {
      const l = [...e.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')].filter(n => n.offsetParent),
        a = l[0],
        b = l.at(-1)
      if (x.shiftKey && document.activeElement === a) {
        x.preventDefault()
        b.focus()
      } else if (!x.shiftKey && document.activeElement === b) {
        x.preventDefault()
        a.focus()
      }
    }
  })
  addEventListener('ozd-cihaz', x => acikId && cihazAc(x.detail))
}
