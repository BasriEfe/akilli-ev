// Evin tek gerçek durumu. 3D sahne, kontrol paneli ve mobil uygulama aynı depoyu kullanır.
// BroadcastChannel sayesinde başka sekmede açık olan sayfa da anında güncellenir.
import { CIHAZLAR, CIHAZ, ESYALAR } from './devices.js'
import { depo } from './i18n.js'
const ANAHTAR = 'ozd-ev-3'
const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('ozd-ev') : null
const varsayilan = () => Object.fromEntries(ESYALAR.map(c => [c.id, { ...structuredClone(c.durum) }]))
// Kayıtlı durumu tarayıcıdan okur
function yukle() {
  const v = varsayilan()
  try {
    const k = JSON.parse(depo.oku(ANAHTAR, '{}'))
    for (const i in k) if (v[i]) Object.assign(v[i], k[i])
  } catch {
    /* bozuk kayıt */
  }
  return v
}
export const durum = yukle()
export const genel = {
  mod: depo.oku('ozd-mod', ''),
  modZ: +depo.oku('ozd-mod-z', '0'),
  gece: depo.oku('ozd-aksam', '1') === '1', // ilk açılış akşam görünümüdür, sonra ziyaretçinin seçimi hatırlanır
  hava: depo.oku('ozd-hava', 'gunesli')
}
const dinleyen = new Set()
export const dinle = f => {
  dinleyen.add(f)
  return () => dinleyen.delete(f)
}
const haber = (tur, id, ek) => dinleyen.forEach(f => f(tur, id, ek))
let bekle
// Değişen durumu kısa bir gecikmeyle tarayıcıya yazar
const kaydet = () => {
  clearTimeout(bekle)
  bekle = setTimeout(() => {
    // "_" ile başlayan alanlar anlık animasyon bilgisidir, kaydedilmez
    depo.yaz(
      ANAHTAR,
      JSON.stringify(durum, (k, v) => (k[0] === '_' ? undefined : v))
    )
  }, 250)
}
// Bir cihazın ayarını değiştirir ve dinleyenlere haber verir
export function ayarla(id, yama, yay = true, sessiz = false) {
  if (!durum[id]) return
  const once = { ...durum[id] }
  // Cihazın ne zaman açıldığı tutulur: uygulama "2 saattir açık" diyebilsin
  if ('on' in yama && !!yama.on !== !!once.on) yama = { ...yama, acildi: yama.on ? Date.now() : 0 }
  if (toplu) sakla(id, yama)
  Object.assign(durum[id], yama)
  kaydet()
  haber('cihaz', id, { once, yama, yerel: yay, toplu: !!toplu || sessiz })
  if (yay) kanal?.postMessage({ t: 'cihaz', id, yama })
}
// Birden çok değişikliği tek iş sayar (sahne, otomasyon) ve eski hâlleri bir kayıtta tutar: geriAl(kayıt)
// ekle verilirse değişiklikler o kayda katılır, böylece sahnenin tetiklediği kural da sahneyle birlikte geri alınır
let toplu = null,
  kesme = 0
const sakla = (id, yama) => {
  for (const k in yama)
    if (k[0] !== '_' && k !== 'acildi' && JSON.stringify(durum[id][k]) !== JSON.stringify(yama[k]))
      (toplu[id] ??= {})[k] ??= structuredClone(durum[id][k])
}
// İçindeki bütün değişiklikler tek seferde geri alınabilsin diye eski hâllerini toplar
export function birlikte(is, ekle) {
  const kayit = ekle || { once: {}, genel: { mod: genel.mod, modZ: genel.modZ, gece: genel.gece }, z: Date.now() }
  toplu = kayit.once
  try {
    is()
  } finally {
    toplu = null
  }
  kayit.n = Object.keys(kayit.once).length
  return kayit
}
// Değişiklikler sırayla görünür (ışıklar tek tek yanar) ama eski hâlleri baştan saklanır
export function sirayla(l, ara = 230) {
  const k = kesme
  if (toplu) for (const [id, yama] of l) sakla(id, yama)
  l.forEach(([id, yama], i) => setTimeout(() => k === kesme && ayarla(id, yama, true, true), i * ara))
}
export function geriAl(kayit) {
  if (!kayit || kayit.bitti) return
  kayit.bitti = true
  kesme++
  genel.geriZ = Date.now()
  for (const id in kayit.once) ayarla(id, kayit.once[id], true, true)
  genelAyarla(kayit.genel)
  haber('geri')
}
export function genelAyarla(yama, yay = true) {
  Object.assign(genel, yama)
  if ('mod' in yama) depo.yaz('ozd-mod', genel.mod)
  if ('modZ' in yama) depo.yaz('ozd-mod-z', genel.modZ)
  if ('gece' in yama) depo.yaz('ozd-aksam', genel.gece ? '1' : '0')
  if ('hava' in yama) depo.yaz('ozd-hava', genel.hava)
  haber('genel', null, { yama, yerel: yay })
  if (yay) kanal?.postMessage({ t: 'genel', yama })
}
// Başka sekmeden gelen haberler. "kayit" evin günlüğüne eklenen satırdır
kanal?.addEventListener('message', ({ data }) => {
  if (data.t === 'cihaz') ayarla(data.id, data.yama, false)
  else if (data.t === 'genel') genelAyarla(data.yama, false)
  else haber(data.t, data.v)
})
export const yayinla = (t, v) => kanal?.postMessage({ t, v })
export const sifirla = () => {
  const v = varsayilan()
  return birlikte(() => {
    for (const i in v) ayarla(i, v[i])
    genelAyarla({ mod: '' })
  })
}
// Anlık güç (W): cihaz kataloğundaki tüketim ve duruma göre
export const guc = id => {
  const c = CIHAZ[id],
    s = durum[id]
  if (!c.watt) return 0
  if (!s.on) return c.watt < 30 ? 0 : 0.5
  if (id === 'kahve' && !(Date.now() - s._brew < 9000)) return 28 // demlemiyorsa yalnızca suyu sıcak tutar
  return c.watt * (s.bri !== undefined ? 0.15 + (0.85 * s.bri) / 100 : 1)
}
export const odaGucu = oda => CIHAZLAR.filter(c => c.oda === oda).reduce((t, c) => t + guc(c.id), 0)
export const toplamGuc = () => CIHAZLAR.reduce((t, c) => t + guc(c.id), 0)
// Tek seferlik haberler (ör. "çamaşırlar bitti") arayüzde bildirim olarak çıkar
export const olay = (mesaj, dugme) => haber('olay', { mesaj, dugme })
// Çamaşır makinesi: yıkama bitince makine kapanır ve haber verir
export function yikamayiBaslat() {
  ayarla('camasir', { on: true, _yika: Date.now() })
  olay(['Yıkama başladı.', 'The wash has started.'])
  return true
}
setInterval(() => {
  const c = durum.camasir
  if (c._yika && c.on && Date.now() - c._yika > 16000) {
    ayarla('camasir', { on: false, _yika: 0 })
    olay(['Yıkama bitti.', 'The wash is finished.'])
  }
}, 1500)
// Bir kontrol şemasındaki eylemi çalıştırır
export function eylem(id, c) {
  if (id === 'camasir' && c.k === '_yika') return yikamayiBaslat()
  const s = durum[id]
  ayarla(id, {
    ...(c.arttir ? { [c.k]: s[c.k] + 1 } : c.azalt ? { [c.k]: Math.max(0, s[c.k] - 1) } : { [c.k]: Date.now() }),
    ...c.yama
  })
  if (c.mesaj) olay(c.mesaj)
}
// Birbirini tetikleyen cihazlar
export function guce(id, on) {
  ayarla(id, { on })
  if (id === 'ocak' && durum.aspirator.oto) ayarla('aspirator', { on })
}
// Zamanlayıcılar: süre dolunca cihaz kapanır
setInterval(() => {
  for (const id in durum) {
    const s = durum[id]
    if (s.bitis && Date.now() > s.bitis) ayarla(id, { on: false, bitis: 0, zaman: 0 })
  }
}, 1000)

// --- Sahne modları: evdeki tüm ilgili cihazları birlikte değiştirir ---
const hepsi = (tur, y) => Object.fromEntries(CIHAZLAR.filter(c => c.tur === tur).map(c => [c.id, y]))
export const MODLAR = {
  sabah: {
    ad: ['Sabah', 'Morning'],
    ikon: 'gunes',
    aciklama: [
      'Perdeler açılır, kahve demlenir, ev 22 dereceye gelir.',
      'Curtains open, coffee brews, the house warms to 22 degrees.'
    ],
    gece: false,
    yap: () => ({
      ...hepsi('perde', { acik: 100 }),
      ...hepsi('isik', { on: true, bri: 45, renk: '#ffd9a8' }),
      kahve: { on: true, _brew: Date.now() },
      'isik-mutfak': { on: true, bri: 80, renk: '#ffe6c4' },
      alarm: { on: true },
      termostat: { on: true, isi: 22 },
      asistan: { on: true },
      sulama: { on: true, _su: Date.now() },
      tente: { acik: 20 },
      kilit: { kilitli: true }
    })
  },
  film: {
    ad: ['Film Gecesi', 'Movie Night'],
    ikon: 'film',
    aciklama: [
      'Işıklar kısılır, perdeler kapanır, TV ve şömine açılır.',
      'Lights dim, curtains close, the TV and fireplace turn on.'
    ],
    gece: true,
    yap: () => ({
      ...hepsi('isik', { on: false }),
      'isik-salon': { on: true, bri: 14, renk: '#ff9a5c' },
      'isik-koridor': { on: true, bri: 12, renk: '#ffb070' },
      'perde-salon': { acik: 0 },
      tv: { on: true, app: 'film', ses: 32 },
      soundbar: { on: true, mod: 'sinema' },
      somine: { on: true, alev: 55 },
      robot: { on: false }
    })
  },
  cikis: {
    ad: ['Evden Çıktım', 'Away'],
    ikon: 'kapi',
    aciklama: [
      'Her şey kapanır, kapı kilitlenir, alarm ve kameralar devreye girer.',
      'Everything turns off, the door locks, alarm and cameras arm.'
    ],
    yap: () => ({
      ...Object.fromEntries(
        CIHAZLAR.filter(c => 'on' in c.durum && !['sensor', 'guvenlik'].includes(c.tur)).map(c => [c.id, { on: false }])
      ),
      ...hepsi('perde', { acik: 30 }),
      kilit: { on: true, kilitli: true },
      alarmpanel: { on: true, mod: 'disari' },
      kamera: { on: true },
      hareket: { on: true },
      robot: { on: true }
    })
  },
  uyku: {
    ad: ['Uyku', 'Sleep'],
    ikon: 'ay',
    aciklama: [
      'Işıklar ve perdeler kapanır, çocuk odasında gece lambası kalır.',
      'Lights and curtains close, the night light stays on.'
    ],
    gece: true,
    yap: () => ({
      ...hepsi('isik', { on: false }),
      ...hepsi('perde', { acik: 0 }),
      tv: { on: false },
      soundbar: { on: false },
      somine: { on: false },
      pc: { on: false },
      yatak: { on: true, isit: 2 },
      basucu: { on: true, bri: 12, renk: '#ff9248' },
      gecelamba: { on: true, bri: 25, renk: '#ffb46b' },
      'klima-yatak': { on: true, isi: 20, mod: 'uyku' },
      gurultu: { on: true },
      kilit: { kilitli: true },
      alarmpanel: { on: true, mod: 'gece' }
    })
  },
  misafir: {
    ad: ['Misafir', 'Guests'],
    ikon: 'kadeh',
    aciklama: [
      'Salon ve balkon aydınlanır, müzik başlar, misafir şifresi açılır.',
      'The living room and balcony light up, music starts, the guest code opens.'
    ],
    yap: () => ({
      ...hepsi('isik', { on: true, bri: 75, renk: '#ffdcae' }),
      soundbar: { on: true, mod: 'muzik' },
      asistan: { on: true },
      somine: { on: true, alev: 40 },
      'isik-balkon': { on: true, bri: 80, renk: '#ffc98a' },
      'perde-salon': { acik: 100 },
      kilit: { misafir: true },
      temizleyici: { on: true }
    })
  },
  tatil: {
    ad: ['Tatil', 'Vacation'],
    ikon: 'bavul',
    aciklama: [
      'Evde biri varmış gibi ışıklar değişir, çiçekler sulanır, fişler kesilir.',
      'Lights change as if someone is home, plants get watered, plugs cut off.'
    ],
    yap: () => ({
      ...Object.fromEntries(CIHAZLAR.filter(c => 'on' in c.durum && c.watt > 40).map(c => [c.id, { on: false }])),
      'isik-salon': { on: true, bri: 60 },
      'isik-calisma': { on: true, bri: 35 },
      priz: { on: false },
      sulama: { on: true, oto: true, _su: Date.now() },
      kilit: { on: true, kilitli: true },
      alarmpanel: { on: true, mod: 'disari' },
      kamera: { on: true },
      termostat: { on: true, isi: 16 },
      buzdolabi: { on: true, tatil: true }
    })
  }
}
// Bir sahnenin bütün cihaz ayarlarını birlikte uygular
export function modUygula(ad) {
  const m = MODLAR[ad],
    y = m.yap()
  const kayit = birlikte(() => {
    for (const id in y) if (durum[id]) ayarla(id, y[id])
    genelAyarla({ mod: ad, modZ: Date.now(), ...(m.gece !== undefined ? { gece: m.gece } : {}) })
  })
  sonSahne = kayit
  haber('sahne', ad, { n: kayit.n })
  return kayit
}
export let sonSahne = null
// Sahne uygulanınca kaç cihazın değişeceği (düğmenin altındaki özet)
export const modSayisi = ad => {
  const y = MODLAR[ad].yap()
  return Object.keys(y).filter(id => durum[id]).length
}
