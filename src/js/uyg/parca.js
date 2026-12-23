// Uygulamanın her ekranında kullanılan küçük parçalar
import { CIHAZ, ODALAR } from '../core/devices.js'
import { T } from '../core/i18n.js'
import { acilir } from '../ui/bagla.js'
import { ikon } from '../ui/ikon.js'
import { kisaAd } from './plan.js'
const B = import.meta.env.BASE_URL

export const anahtar = (id, ad) => `<button type="button" class="anahtar" role="switch" data-tog="${id}" aria-label="${T(ad)}"><i></i></button>`
// Cihaz satırı: görsel, ad, anlık durum ve anahtar
export const satir = c => `<li data-kart data-cihaz="${c.id}"><img src="${B}img/cihaz/${c.id}.webp" alt="" width="440" height="440" loading="lazy"><button type="button" data-git="cihaz/${c.id}">${T(c.ad)}<small data-oz="${c.id}"></small></button>${acilir(c.id) ? anahtar(c.id, c.ad) : ikon('sag', 20)}</li>`
export const gorsel = (id, ek = '') => `<img ${ek} src="${B}img/cihaz/${id}.webp" alt="" width="440" height="440" loading="lazy">`
export const odaAdi = id => kisaAd(CIHAZ[id].oda)
export const baslik = (ad, { geri, ek = '' } = {}) => `<header class="e-bas">${geri ? `<button type="button" class="yuvarlak" data-geri aria-label="${T(['Geri', 'Back'])}">${ikon('geri')}</button>` : ''}<h2 tabindex="-1">${T(ad)}</h2>${ek}</header>`
export const bolum = (grup, secili, liste, ad) => `<div class="parcali" role="group" aria-label="${T(ad)}" style="--n:${liste.length}">${liste.map(([k, a]) => `<button type="button" data-${grup}="${k}" aria-pressed="${k === secili}">${T(a)}</button>`).join('')}</div>`
export const saatKisa = z => new Date(z).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
export { ODALAR }
