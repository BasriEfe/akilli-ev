// Enerji modeli: örnek gün, hafta ve yıl verisi. Cihaz kataloğuna ve seçilen havaya göre hesaplanır.
import { genel } from './store.js'
export const PANEL_KW = 5.2,
  PIL_KWH = 10,
  TARIFE = 3.1
// Saatlik ev tüketimi (kW): sabah kahvesi, öğle, akşam yemeği tepeleri
export const YUK = [
  0.42, 0.38, 0.36, 0.35, 0.36, 0.48, 0.95, 1.72, 1.38, 0.82, 0.74, 0.78, 1.12, 0.96, 0.72, 0.74, 0.92, 1.36, 2.14,
  2.62, 2.2, 1.62, 1.02, 0.62
]
const HAVA = { gunesli: 1, bulutlu: 0.48, yagmurlu: 0.2 }
export const uretim = (s, hava = genel.hava) =>
  Math.max(0, Math.sin(((s - 6.6) / 10.8) * Math.PI)) ** 1.25 * PANEL_KW * 0.62 * (HAVA[hava] ?? 1)
// Günün her saati için elektriğin nereden geldiği (kW). Panel, pil, güneş ve yük değiştirilebilir
export function gun(hava = genel.hava, { panel = PANEL_KW, kapasite = PIL_KWH, gunes = 1, yuk = 1 } = {}) {
  let pil = kapasite * 0.35
  const g = { gunes: [], pil: [], sebeke: [], uretim: [], doluluk: [] }
  // İlk tur pilin sabahki doluluğunu bulur, ikinci tur kaydedilir
  for (let tur = 0; tur < 2; tur++)
    for (let s = 0; s < 24; s++) {
      const u = ((uretim(s + 0.5, hava) * panel) / PANEL_KW) * gunes,
        y = YUK[s] * yuk,
        d = Math.min(u, y)
      pil = Math.min(kapasite, pil + (u - d) * 0.94)
      const p = Math.max(0, Math.min(y - d, pil - 0.5, 2.4))
      pil -= p
      if (!tur) continue
      g.gunes.push(d)
      g.pil.push(p)
      g.sebeke.push(y - d - p)
      g.uretim.push(u)
      g.doluluk.push(kapasite ? (pil / kapasite) * 100 : 0)
    }
  return g
}
const top = l => l.reduce((a, b) => a + b, 0)
export function gunOzet(hava) {
  const g = gun(hava),
    t = top(YUK),
    k = t - top(g.sebeke)
  return { uretim: top(g.uretim), tuketim: t, oz: (k / t) * 100, kazanc: k * TARIFE, sebeke: top(g.sebeke) }
}

// Günün herhangi bir anı: saat başları arasında yumuşak geçer. Pil eksiyse doluyor demektir
export function an(saat, hava = genel.hava) {
  const g = gun(hava),
    s = (saat - 0.5 + 24) % 24,
    i = Math.floor(s),
    k = s - i,
    al = l => l[i] + (l[(i + 1) % 24] - l[i]) * k
  const gunes = uretim(saat, hava),
    ev = al(YUK),
    pil = al(g.pil) - Math.max(0, gunes - ev) * (al(g.doluluk) < 97 ? 1 : 0)
  return { gunes, ev, pil, sebeke: ev - gunes - pil, doluluk: al(g.doluluk) }
}

// Ay ay güneşin gücü ve evin yükü (yazın klima, kışın ısıtma)
const AY_GUNES = [0.78, 0.92, 1.1, 1.24, 1.38, 1.48, 1.5, 1.42, 1.24, 1.02, 0.84, 0.72],
  AY_YUK = [1.06, 1, 0.94, 0.88, 0.86, 1.02, 1.24, 1.22, 0.98, 0.88, 0.94, 1.08],
  GUN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export function yil(panel = PANEL_KW, kapasite = PIL_KWH) {
  const y = { gunes: [], pil: [], sebeke: [] }
  AY_GUNES.forEach((gunes, m) => {
    const g = gun('gunesli', { panel, kapasite, gunes: gunes * 0.84, yuk: AY_YUK[m] })
    for (const k in y) y[k].push(top(g[k]) * GUN[m])
  })
  return y
}
export function yilOzet(y = yil()) {
  const k = top(y.gunes) + top(y.pil),
    t = k + top(y.sebeke)
  return { tuketim: t, oz: (k / t) * 100, kazanc: k * TARIFE }
}
export const AYLAR = [
  ['Oca', 'Jan'],
  ['Şub', 'Feb'],
  ['Mar', 'Mar'],
  ['Nis', 'Apr'],
  ['May', 'May'],
  ['Haz', 'Jun'],
  ['Tem', 'Jul'],
  ['Ağu', 'Aug'],
  ['Eyl', 'Sep'],
  ['Eki', 'Oct'],
  ['Kas', 'Nov'],
  ['Ara', 'Dec']
]
