// Uygulamayı kurma: tarayıcı destekliyorsa kendi penceresi açılır, yoksa cihaza göre adım gösterilir
import { T } from '../core/i18n.js'
let istek = null
const ua = navigator.userAgent
const ios = /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)
// Ziyaretçinin cihazı: kurulum adımları buna göre açılır
export const platform = () => (ios ? 'ios' : /Android/.test(ua) ? 'android' : 'bilgisayar')
// Uygulamayı ana ekrana ekler. Tarayıcı kendi penceresini açamıyorsa adımları gösterir
export function kurulum() {
  if ('serviceWorker' in navigator && !import.meta.env.DEV) navigator.serviceWorker.register('./sw.js').catch(() => {})
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone)
    document.documentElement.classList.add('kurulu')
  addEventListener('appinstalled', () => document.documentElement.classList.add('kurulu'))
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    istek = e
  })
  const k = document.getElementById('kur-kutu')
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-kapa]') || e.target === k) return k?.close()
    if (!e.target.closest('[data-kur]')) return
    if (istek) {
      istek.prompt()
      await istek.userChoice
      istek = null
      return
    }
    const safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua)
    document.getElementById('kur-metin').textContent = T(
      ios
        ? ["Paylaş düğmesine, sonra Ana Ekrana Ekle'ye dokun.", 'Tap Share, then Add to Home Screen.']
        : /Android/.test(ua)
          ? ["Tarayıcı menüsünden Uygulamayı yükle'ye dokun.", 'Choose Install app from the browser menu.']
          : safari
            ? ["Dosya menüsünden Dock'a Ekle'yi seç.", 'Choose File, then Add to Dock.']
            : [
                'Adres çubuğundaki yükle simgesine bas. Simge yoksa Chrome ya da Edge kullan.',
                'Press the install icon in the address bar. If there is none, use Chrome or Edge.'
              ]
    )
    k.showModal()
  })
}
