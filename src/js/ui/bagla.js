// Sayfadaki küçük canlı parçalar: HTML'deki data-* işaretleri evin durumuna bağlanır
// data-oz="cihaz" kısa durum, data-tog="cihaz" aç/kapat, data-mod="sahne", data-watt="oda|*" anlık güç
import {
  durum,
  dinle,
  guce,
  ayarla,
  modUygula,
  genel,
  odaGucu,
  toplamGuc,
  MODLAR,
  olay,
  geriAl
} from '../core/store.js'
import { dilDegisince, sayi } from '../core/i18n.js'
import { ozet } from './panel.js'
import { cal } from './ses.js'
const acikMi = id => {
  const s = durum[id]
  return 'on' in s ? !!s.on : 'kilitli' in s ? s.kilitli : 'acik' in s ? s.acik === true || s.acik > 0 : false
}
export const acilir = id => 'on' in durum[id] || typeof durum[id].acik === 'number'
// İşaretli yerleri son duruma göre yazar
export function guncelle(kok = document) {
  kok.querySelectorAll('[data-oz]').forEach(e => {
    const m = ozet(e.dataset.oz)
    if (e.textContent !== m) e.textContent = m
  })
  kok.querySelectorAll('[data-tog]').forEach(e => {
    const v = String(acikMi(e.dataset.tog))
    if (e.getAttribute('aria-checked') !== v) {
      e.setAttribute('aria-checked', v)
      e.closest('[data-kart]')?.classList.toggle('acik', v === 'true')
    }
  })
  kok.querySelectorAll('[data-mod]').forEach(e => e.setAttribute('aria-pressed', genel.mod === e.dataset.mod))
  kok.querySelectorAll('[data-watt]').forEach(e => {
    e.textContent = sayi(e.dataset.watt === '*' ? toplamGuc() : odaGucu(e.dataset.watt)) + ' W'
  })
}
// İşaretli düğmeleri cihazlara bağlar
export function bagla(kok = document) {
  kok.addEventListener('click', e => {
    const t = e.target.closest('[data-tog]')
    if (t) {
      e.preventDefault()
      const id = t.dataset.tog,
        v = !acikMi(id)
      'on' in durum[id] ? guce(id, v) : ayarla(id, { acik: v ? 100 : 0 })
      cal(v ? 'ac' : 'kapa')
      navigator.vibrate?.(8)
    }
    const m = e.target.closest('button[data-mod]')
    if (m) {
      const kayit = modUygula(m.dataset.mod)
      cal('gecis')
      const a = MODLAR[m.dataset.mod].ad
      olay([`${a[0]} sahnesi uygulandı.`, `${a[1]} scene applied.`], {
        ad: ['Geri al', 'Undo'],
        yap: () => geriAl(kayit)
      })
    }
  })
  let bekle
  const g = () => {
    cancelAnimationFrame(bekle)
    bekle = requestAnimationFrame(() => guncelle(kok))
  }
  dinle(g)
  dilDegisince(g)
  guncelle(kok)
}
