// Uygulamayı kurma: tarayıcı destekliyorsa kendi penceresi açılır, yoksa cihaza göre adım gösterilir
import { T } from '../core/i18n.js'
let istek = null
export function kurulum() {
  if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register('./sw.js').catch(() => {})
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) document.documentElement.classList.add('kurulu')
  addEventListener('appinstalled', () => document.documentElement.classList.add('kurulu'))
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); istek = e })
  const k = document.getElementById('kur-kutu')
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-kapa]') || e.target === k) return k?.close()
    if (!e.target.closest('[data-kur]')) return
    if (istek) { istek.prompt(); await istek.userChoice; istek = null; return }
    const u = navigator.userAgent, ios = /iPhone|iPad/.test(u) || /Mac/.test(u) && navigator.maxTouchPoints > 1, safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(u)
    document.getElementById('kur-metin').textContent = T(ios ? ['Paylaş düğmesine, sonra Ana Ekrana Ekle\'ye dokun.', 'Tap Share, then Add to Home Screen.'] : /Android/.test(u) ? ['Tarayıcı menüsünden Uygulamayı yükle\'ye dokun.', 'Choose Install app from the browser menu.'] : safari ? ['Dosya menüsünden Dock\'a Ekle\'yi seç.', 'Choose File, then Add to Dock.'] : ['Adres çubuğundaki yükle simgesine bas. Simge yoksa Chrome ya da Edge kullan.', 'Press the install icon in the address bar. If there is none, use Chrome or Edge.']); k.showModal()
  })
}
