// Izgara katmanı: tasarımın 12 kolonunu (telefonda 4) sayfanın üstünde gösterir.
// Açıkken bütün sayfalarda kalır, böylece Photoshop dosyasıyla yan yana karşılaştırılabilir.
import { T, dilDegisince } from '../core/i18n.js'

const ANAHTAR = 'ozd-izgara'
let katman

export const izgaraAcik = () => {
  try {
    return sessionStorage.getItem(ANAHTAR) === '1'
  } catch {
    return false
  }
}

// 12 kolonlu ızgarayı sayfanın üstüne serer ya da kaldırır
export function izgaraGoster(ac) {
  try {
    ac ? sessionStorage.setItem(ANAHTAR, '1') : sessionStorage.removeItem(ANAHTAR)
  } catch {
    /* gizli pencere */
  }
  document.documentElement.classList.toggle('izgarali', ac)
  if (ac && !katman) {
    katman = document.createElement('div')
    katman.className = 'izgara-katman'
    katman.innerHTML = `<div class="sar" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><button type="button" class="dugme"></button>`
    katman.querySelector('button').onclick = () => izgaraGoster(false)
    document.body.append(katman)
    const yaz = () => {
      katman.querySelector('button').textContent = T(['Izgarayı kapat', 'Hide the grid'])
    }
    yaz()
    dilDegisince(yaz)
    katman.offsetWidth // başlangıç hâli çizilsin ki kolonlar sırayla insin
  }
  katman?.classList.toggle('var', ac)
  document.dispatchEvent(new CustomEvent('izgara', { detail: ac }))
}
