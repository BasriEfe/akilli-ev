// Enerji modeli: örnek gün, hafta ve yıl verisi. Cihaz kataloğuna ve seçilen havaya göre hesaplanır.
import { genel } from './store.js'
export const PANEL_KW = 5.2, PIL_KWH = 10, TARIFE = 3.1
// Saatlik ev tüketimi (kW): sabah kahvesi, öğle, akşam yemeği tepeleri
export const YUK = [.42, .38, .36, .35, .36, .48, .95, 1.72, 1.38, .82, .74, .78, 1.12, .96, .72, .74, .92, 1.36, 2.14, 2.62, 2.2, 1.62, 1.02, .62]
const HAVA = { gunesli: 1, bulutlu: .48, yagmurlu: .2 }
export const uretim = (s, hava = genel.hava) => Math.max(0, Math.sin((s - 6.6) / 10.8 * Math.PI)) ** 1.25 * PANEL_KW * .62 * (HAVA[hava] ?? 1)
// Günün her saati için elektriğin nereden geldiği (kW)
export function gun(hava = genel.hava) {
  let pil = PIL_KWH * .35; const g = { gunes: [], pil: [], sebeke: [], uretim: [], doluluk: [] }
  for (let tur = 0; tur < 2; tur++) for (let s = 0; s < 24; s++) { const u = uretim(s + .5, hava), y = YUK[s], d = Math.min(u, y); pil = Math.min(PIL_KWH, pil + (u - d) * .94); const p = Math.min(y - d, pil - .5 > 0 ? pil - .5 : 0, 2.4); pil -= p; if (tur) { g.gunes.push(d); g.pil.push(p); g.sebeke.push(y - d - p); g.uretim.push(u); g.doluluk.push(pil / PIL_KWH * 100) } }
  return g
}
const top = l => l.reduce((a, b) => a + b, 0)
export function gunOzet(hava) { const g = gun(hava), t = top(YUK), k = t - top(g.sebeke); return { uretim: top(g.uretim), tuketim: t, oz: k / t * 100, kazanc: k * TARIFE, sebeke: top(g.sebeke) } }
// Aylık kWh: güneş, pil, şebeke
const AY = [[158, 74, 176], [182, 88, 120], [214, 104, 66], [221, 110, 34], [226, 112, 18], [262, 128, 36], [304, 146, 78], [296, 144, 82], [246, 122, 40], [214, 102, 50], [176, 82, 108], [150, 68, 182]]
export const yil = { gunes: AY.map(a => a[0]), pil: AY.map(a => a[1]), sebeke: AY.map(a => a[2]) }
export const AYLAR = [['Oca', 'Jan'], ['Şub', 'Feb'], ['Mar', 'Mar'], ['Nis', 'Apr'], ['May', 'May'], ['Haz', 'Jun'], ['Tem', 'Jul'], ['Ağu', 'Aug'], ['Eyl', 'Sep'], ['Eki', 'Oct'], ['Kas', 'Nov'], ['Ara', 'Dec']]
export const yilOzet = () => { const k = top(yil.gunes) + top(yil.pil), t = k + top(yil.sebeke); return { tuketim: t, oz: k / t * 100, kazanc: k * TARIFE } }
