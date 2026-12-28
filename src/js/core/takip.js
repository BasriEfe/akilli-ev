// Takip: evin durumundan özet çıkarır. Durum cümlesi, çalışan cihazlar, oda iklimi, enerji akışı, bakım ve gün batımı
import { CIHAZLAR, CIHAZ, ODALAR } from './devices.js'
import { durum, genel, guc, toplamGuc, ayarla } from './store.js'
import { uretim, gun, YUK, TARIFE } from './enerji.js'
import { sayi, depo } from './i18n.js'

export const HAVA = {
  gunesli: { ad: ['Güneşli', 'Sunny'], ikon: 'gunes', isi: 19 },
  bulutlu: { ad: ['Bulutlu', 'Cloudy'], ikon: 'bulut', isi: 16 },
  yagmurlu: { ad: ['Yağmurlu', 'Rainy'], ikon: 'yagmur', isi: 13 }
}
// Gece görünümünde ve güneş battıktan sonra "güneşli" yerine "açık" denir, dışarısı birkaç derece serindir
export const hava = (t = new Date()) => {
  const h = HAVA[genel.hava] || HAVA.gunesli,
    saat = t.getHours() + t.getMinutes() / 60,
    gunes = gunesSaati(t)
  if (!genel.gece && saat > gunes.dogus && saat < gunes.batis) return h
  return { ...h, ...(h === HAVA.gunesli ? { ad: ['Açık', 'Clear'], ikon: 'ay' } : {}), isi: h.isi - 5 }
}
export const isikMi = c => c.tur === 'isik' || c.tur === 'isik2'
export const acikIsik = oda => CIHAZLAR.filter(c => isikMi(c) && (!oda || c.oda === oda) && durum[c.id].on)
export const acikCihazlar = () =>
  CIHAZLAR.filter(c => (c.tur === 'perde' ? durum[c.id].acik > 0 : durum[c.id].on && c.watt > 2))

// --- Ana ekranın başındaki cümle: evde şu an ne oluyor? ---
export function evCumlesi() {
  const n = acikIsik().length,
    h = hava(),
    alarm = durum.alarmpanel.mod,
    ic = iklim('salon').isi
  const isik = n ? [`${n} ışık açık`, `${n} light${n > 1 ? 's' : ''} on`] : ['ışıklar kapalı', 'lights off']
  const kapi = durum.kilit.kilitli ? ['Kapı kilitli', 'Door locked'] : ['Giriş kapısı açık', 'The front door is open']
  const gz = h.ad.map(a => a.toLocaleLowerCase('tr'))
  return {
    uyari: !durum.kilit.kilitli,
    baslik:
      alarm === 'disari' && durum.kilit.kilitli
        ? ['Ev korumada, kapı kilitli', 'House armed, door locked']
        : [`${kapi[0]}, ${isik[0]}`, `${kapi[1]}, ${isik[1]}`],
    alt: [`İçerisi ${ic}°, dışarısı ${h.isi}° ve ${gz[0]}`, `${ic}° inside, ${h.isi}° and ${gz[1]} outside`]
  }
}

// --- Oda iklimi: termostat, klima ve odanın yerine göre ---
const FARK = { salon: 0, mutfak: 0.8, yatak: -1, cocuk: -0.4, calisma: 0.3, banyo1: 1.6, banyo2: 1.4, koridor: -0.6 }
const NEM = {
  salon: 46,
  mutfak: 51,
  yatak: 48,
  cocuk: 49,
  calisma: 43,
  banyo1: 62,
  banyo2: 60,
  koridor: 45,
  balkon: 58
}
export function iklim(o) {
  if (o === 'balkon') return { isi: hava().isi, nem: genel.hava === 'yagmurlu' ? 86 : NEM.balkon }
  const k = durum['klima-' + o],
    t = durum.termostat
  const isi = k?.on ? k.isi : (t.on ? t.isi : 18) + FARK[o] + (o === 'salon' && durum.somine.on ? 1.5 : 0)
  return { isi: Math.round(isi), nem: NEM[o] + (durum.dus.on && o === 'banyo1' ? 18 : 0) }
}

// --- Şu an çalışanlar: ne yapıyor, ne kadar kaldı ---
const ASAMA = {
  kahve: ['_brew', 9, ['Kahve demleniyor', 'Coffee is brewing']],
  camasir: ['_yika', 16, ['Yıkıyor', 'Washing']],
  sulama: ['_su', 6, ['Çiçekler sulanıyor', 'Watering the plants']]
}
const YAPIYOR = {
  tv: s =>
    ({
      film: ['Film oynuyor', 'Playing a movie'],
      muzik: ['Müzik çalıyor', 'Playing music'],
      belgesel: ['Belgesel oynuyor', 'Playing a documentary']
    })[s.app] || ['Ana ekranda', 'On the home screen'],
  soundbar: s => (s.mod === 'sinema' ? ['Sinema sesi', 'Cinema sound'] : ['Müzik çalıyor', 'Playing music']),
  robot: s => [`${ODALAR[s.bolge].ad[0]} süpürülüyor`, `Vacuuming the ${ODALAR[s.bolge].ad[1].toLowerCase()}`],
  firin: s => [`${s.isi} derecede pişiriyor`, `Baking at ${s.isi} degrees`],
  ocak: () => ['Ocak açık', 'The hob is on'],
  aspirator: s => [`${s.hiz}. hızda çekiyor`, `Running at speed ${s.hiz}`],
  somine: s => [`Yanıyor, alev %${s.alev}`, `Burning at ${s.alev}%`],
  dus: s => [`${s.isi} derece su akıyor`, `Running at ${s.isi} degrees`],
  bulasik: () => ['Bulaşıklar yıkanıyor', 'Washing the dishes'],
  kurutucu: () => ['Çamaşırlar kuruyor', 'Drying the laundry'],
  camasir: () => ['Çamaşırlar yıkanıyor', 'Washing the laundry'],
  'klima-salon': s => [
    `${s.isi} dereceye ${s.mod === 'isit' ? 'ısıtıyor' : 'soğutuyor'}`,
    `${s.mod === 'isit' ? 'Heating' : 'Cooling'} to ${s.isi} degrees`
  ]
}
YAPIYOR['klima-yatak'] = YAPIYOR['klima-salon']
// Şu an çalışan cihazlar ve ne yaptıkları
export function calisanlar() {
  const l = []
  for (const c of CIHAZLAR) {
    const s = durum[c.id],
      a = ASAMA[c.id],
      gecen = a && s[a[0]] ? (Date.now() - s[a[0]]) / 1000 : 1e9
    if (a && gecen < a[1]) l.push({ id: c.id, ne: a[2], kalan: a[1] - gecen, oran: gecen / a[1] })
    else if (s.on && YAPIYOR[c.id])
      l.push({
        id: c.id,
        ne: YAPIYOR[c.id](s),
        kalan: s.bitis > Date.now() ? (s.bitis - Date.now()) / 1000 : 0,
        zaman: s.zaman
      })
  }
  return l.sort((x, y) => (y.oran ? 1 : 0) - (x.oran ? 1 : 0) || guc(y.id) - guc(x.id))
}
export const sureYaz = sn =>
  sn < 90
    ? [`${Math.ceil(sn)} sn kaldı`, `${Math.ceil(sn)} s left`]
    : [`${Math.ceil(sn / 60)} dk kaldı`, `${Math.ceil(sn / 60)} min left`]
// Cihazın ne zamandır açık olduğu
export function acikSure(id) {
  const t = durum[id].acildi
  if (!t || !durum[id].on) return null
  const dk = Math.floor((Date.now() - t) / 6e4)
  return dk < 1
    ? ['şimdi açıldı', 'just now']
    : dk < 60
      ? [`${dk} dakikadır açık`, `on for ${dk} min`]
      : [`${Math.floor(dk / 60)} saattir açık`, `on for ${Math.floor(dk / 60)} h`]
}

// --- Enerji: bugünün şu ana kadarki kısmı ve anlık akış (kW) ---
export function akis() {
  const s = new Date(),
    saat = s.getHours() + s.getMinutes() / 60,
    ev = toplamGuc() / 1000,
    gunes = durum.gunes.on ? uretim(saat) : 0
  const doluluk = gun().doluluk[s.getHours()],
    fazla = gunes - ev
  const pil = durum.gunes.batarya
    ? fazla > 0
      ? doluluk < 98
        ? -Math.min(3, fazla)
        : 0
      : doluluk > 6
        ? Math.min(2.4, -fazla)
        : 0
    : 0
  return { gunes, ev, pil, sebeke: ev - gunes - pil, doluluk }
}
const saateKadar = v => {
  const s = new Date(),
    n = s.getHours()
  return v.slice(0, n).reduce((a, b) => a + b, 0) + ((v[n] || 0) * s.getMinutes()) / 60
}
export function bugun() {
  const g = gun(),
    kwh = saateKadar(YUK),
    sebeke = saateKadar(g.sebeke)
  return { kwh, uretim: saateKadar(g.uretim), sebeke, tl: sebeke * TARIFE, oz: kwh ? (1 - sebeke / kwh) * 100 : 0 }
}
// Cihaz payları: her cihazın gün içi alışkanlığı, evin saatlik toplamına bölüştürülür. Toplam her zaman tutar
const SAAT = {
  sabit: () => 1,
  aksam: h => (h >= 18 && h < 24 ? 1 : h === 7 || h === 17 ? 0.4 : 0.02),
  sabah: h => (h >= 6 && h < 9 ? 1 : 0.03),
  yemek: h => (h === 12 || h === 19 || h === 18 ? 1 : h === 7 || h === 13 ? 0.35 : 0.01),
  gunduz: h => (h >= 10 && h < 16 ? 1 : 0.02),
  gece: h => (h >= 22 || h < 7 ? 1 : 0.08)
}
const ALISKANLIK = {
  buzdolabi: ['sabit', 0.55],
  tv: ['aksam', 0.8],
  soundbar: ['aksam', 0.3],
  kahve: ['sabah', 0.16],
  firin: ['yemek', 0.3],
  ocak: ['yemek', 0.34],
  aspirator: ['yemek', 0.4],
  bulasik: ['aksam', 0.16],
  camasir: ['gunduz', 0.13],
  kurutucu: ['gunduz', 0.1],
  robot: ['gunduz', 0.5],
  'klima-salon': ['gunduz', 0.1],
  'klima-yatak': ['gece', 0.1],
  somine: ['aksam', 0.08],
  temizleyici: ['sabit', 0.5],
  'temizleyici-cocuk': ['gece', 0.6]
}
const TUR = {
  isik: ['aksam', 0.7],
  isik2: ['aksam', 0.6],
  guvenlik: ['sabit', 1],
  sensor: ['sabit', 1],
  bakim: ['sabah', 0.4],
  bahce: ['sabah', 0.3],
  perde: ['sabah', 0.02],
  konfor: ['sabit', 0.4],
  iklim: ['sabit', 0.5],
  asistan: ['sabit', 0.6]
}
let pay
// Cihazların günlük tüketimdeki payı
function paylar() {
  if (pay) return pay
  const ham = {}
  for (const c of CIHAZLAR) {
    if (!c.watt) continue
    const [p, k] = ALISKANLIK[c.id] || TUR[c.tur] || ['sabit', 0.4]
    ham[c.id] = Array.from({ length: 24 }, (_, h) => c.watt * k * SAAT[p](h))
  }
  const top = Array.from({ length: 24 }, (_, h) => Object.values(ham).reduce((t, v) => t + v[h], 0))
  pay = {}
  for (const id in ham) pay[id] = ham[id].map((v, h) => (v / top[h]) * YUK[h])
  return pay
}
export const cihazGunu = id => paylar()[id] || Array(24).fill(0) // 24 saatlik kWh
export const cihazBugun = id => saateKadar(cihazGunu(id))
export const enCok = (n = 3) =>
  Object.keys(paylar())
    .map(id => ({ id, kwh: cihazBugun(id) }))
    .sort((a, b) => b.kwh - a.kwh)
    .slice(0, n)

// --- Bakım: sensör pilleri ve filtreler ---
const PIL = {
  duman: 82,
  'sizinti-mutfak': 64,
  'sizinti-banyo1': 71,
  'sizinti-banyo2': 14,
  hareket: 57,
  'sensor-cocuk': 76,
  istasyon: 90,
  zil: 43
}
const FILTRE = {
  temizleyici: [['HEPA filtre', 'HEPA filter'], 23, 180],
  robot: [['Yan fırça', 'Side brush'], 9, 120],
  kahve: [['Kireç temizliği', 'Descaling'], 31, 60],
  buzdolabi: [['Su filtresi', 'Water filter'], 74, 180],
  aspirator: [['Yağ filtresi', 'Grease filter'], 48, 90]
}
let yenilenen = {}
try {
  yenilenen = JSON.parse(depo.oku('ozd-bakim', '{}'))
} catch {
  /* bozuk kayıt */
}
export const piller = () =>
  Object.entries(PIL)
    .map(([id, y]) => ({ id, yuzde: yenilenen[id] ? 100 : y }))
    .sort((a, b) => a.yuzde - b.yuzde)
// Değişmesi yaklaşan filtreler, en yakını başta
export const filtreler = () =>
  Object.entries(FILTRE)
    .map(([id, [ad, kalan, omur]]) => ({
      id,
      ad,
      omur,
      kalan: yenilenen[id] ? Math.max(0, omur - Math.floor((Date.now() - yenilenen[id]) / 864e5)) : kalan
    }))
    .sort((a, b) => a.kalan / a.omur - b.kalan / b.omur)
export const yenile = id => {
  yenilenen[id] = Date.now()
  depo.yaz('ozd-bakim', JSON.stringify(yenilenen))
  ayarla(id, {})
}
export const bakimSayisi = () =>
  piller().filter(p => p.yuzde < 20).length + filtreler().filter(f => f.kalan < 10).length

// --- Güneş: Antalya için gün doğumu ve gün batımı (36.9 kuzey, 30.7 doğu) ---
export function gunesSaati(t = new Date()) {
  const n = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 864e5),
    R = Math.PI / 180,
    b = (360 / 365) * (n - 81) * R
  const denk = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b),
    egim = 23.45 * Math.sin(b) * R
  const yari =
    Math.acos((Math.sin(-0.833 * R) - Math.sin(36.9 * R) * Math.sin(egim)) / (Math.cos(36.9 * R) * Math.cos(egim))) /
    R /
    15
  const ogle = 12 - (30.7 - 45) / 15 - denk / 60
  return { dogus: ogle - yari, batis: ogle + yari }
}
export const saatYaz = s => {
  const d = Math.round(s * 60) % 1440 // önce dakikaya yuvarlanır: 17.59,6 "17:00" değil "18:00" yazılır
  return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`
}
export const oran = (v, b = 0) => [`%${sayi(v, b)}`, `${sayi(v, b)}%`]
export { CIHAZ }
