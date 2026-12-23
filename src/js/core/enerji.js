// Enerji modeli: örnek gün, hafta ve yıl verisi. Cihaz kataloğuna ve seçilen havaya göre hesaplanır.
import { genel } from './store.js'
export const PANEL_KW = 5.2, PIL_KWH = 10, TARIFE = 3.1
// Saatlik ev tüketimi (kW): sabah kahvesi, öğle, akşam yemeği tepeleri
export const YUK = [.42, .38, .36, .35, .36, .48, .95, 1.72, 1.38, .82, .74, .78, 1.12, .96, .72, .74, .92, 1.36, 2.14, 2.62, 2.2, 1.62, 1.02, .62]
const HAVA = { gunesli: 1, bulutlu: .48, yagmurlu: .2 }
export const uretim = (s, hava = genel.hava) => Math.max(0, Math.sin((s - 6.6) / 10.8 * Math.PI)) ** 1.25 * PANEL_KW * .62 * (HAVA[hava] ?? 1)
// Günün her saati için elektriğin nereden geldiği (kW). Panel, pil, güneş ve yük değiştirilebilir
export function gun(hava = genel.hava, { panel = PANEL_KW, kapasite = PIL_KWH, gunes = 1, yuk = 1 } = {}) {
  let pil = kapasite * .35
  const g = { gunes: [], pil: [], sebeke: [], uretim: [], doluluk: [] }
  // İlk tur pilin sabahki doluluğunu bulur, ikinci tur kaydedilir
  for (let tur = 0; tur < 2; tur++) for (let s = 0; s < 24; s++) {
    const u = uretim(s + .5, hava) * panel / PANEL_KW * gunes, y = YUK[s] * yuk, d = Math.min(u, y)
    pil = Math.min(kapasite, pil + (u - d) * .94)
    const p = Math.max(0, Math.min(y - d, pil - .5, 2.4)); pil -= p
    if (!tur) continue
    g.gunes.push(d); g.pil.push(p); g.sebeke.push(y - d - p); g.uretim.push(u); g.doluluk.push(kapasite ? pil / kapasite * 100 : 0)
  }
  return g
}
const top = l => l.reduce((a, b) => a + b, 0)
export function gunOzet(hava) { const g = gun(hava), t = top(YUK), k = t - top(g.sebeke); return { uretim: top(g.uretim), tuketim: t, oz: k / t * 100, kazanc: k * TARIFE, sebeke: top(g.sebeke) } }

// Günün herhangi bir anı: saat başları arasında yumuşak geçer. Pil eksiyse doluyor demektir
export function an(saat, hava = genel.hava) {
  const g = gun(hava), s = (saat - .5 + 24) % 24, i = Math.floor(s), k = s - i, al = l => l[i] + (l[(i + 1) % 24] - l[i]) * k
  const gunes = uretim(saat, hava), ev = al(YUK), pil = al(g.pil) - Math.max(0, gunes - ev) * (al(g.doluluk) < 97 ? 1 : 0)
  return { gunes, ev, pil, sebeke: ev - gunes - pil, doluluk: al(g.doluluk) }
}

// Ay ay güneşin gücü ve evin yükü (yazın klima, kışın ısıtma)
const AY_GUNES = [.78, .92, 1.1, 1.24, 1.38, 1.48, 1.5, 1.42, 1.24, 1.02, .84, .72], AY_YUK = [1.06, 1, .94, .88, .86, 1.02, 1.24, 1.22, .98, .88, .94, 1.08], GUN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export function yil(panel = PANEL_KW, kapasite = PIL_KWH) {
  const y = { gunes: [], pil: [], sebeke: [] }
  AY_GUNES.forEach((gunes, m) => {
    const g = gun('gunesli', { panel, kapasite, gunes: gunes * .84, yuk: AY_YUK[m] })
    for (const k in y) y[k].push(top(g[k]) * GUN[m])
  })
  return y
}
export function yilOzet(y = yil()) { const k = top(y.gunes) + top(y.pil), t = k + top(y.sebeke); return { tuketim: t, oz: k / t * 100, kazanc: k * TARIFE } }
export const AYLAR = [['Oca', 'Jan'], ['Şub', 'Feb'], ['Mar', 'Mar'], ['Nis', 'Apr'], ['May', 'May'], ['Haz', 'Jun'], ['Tem', 'Jul'], ['Ağu', 'Aug'], ['Eyl', 'Sep'], ['Eki', 'Oct'], ['Kas', 'Nov'], ['Ara', 'Dec']]
