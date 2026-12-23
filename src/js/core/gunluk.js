// Evin günlüğü: olan her şey saatiyle buraya yazılır. Uygulamadaki Takip sekmesi ve cihaz geçmişi bunu okur.
import { CIHAZ, CIHAZLAR } from './devices.js'
import { dinle, yayinla, MODLAR, durum } from './store.js'
import { depo, adet } from './i18n.js'

const ANAHTAR = 'ozd-gunluk-2',
  EN_COK = 160,
  GUN = 864e5
const dinleyen = new Set()
export const gunlukDinle = f => {
  dinleyen.add(f)
  return () => dinleyen.delete(f)
}
const bugun = () => new Date().setHours(0, 0, 0, 0)

// Örnek geçmiş: uygulama ilk açıldığında bugünün şu ana kadarki akışı hazır gelir
// [gün farkı, saat, tür, ikon, Türkçe, İngilizce, cihaz]
const ORNEK = [
  [-1, '19:42', 'enerji', 'pil', 'Ev pili devreye girdi', 'The home battery took over', 'gunes'],
  [-1, '21:05', 'sahne', 'film', 'Film Gecesi sahnesi uygulandı', 'Movie Night scene applied', 'tv'],
  [-1, '23:20', 'sahne', 'ay', 'Uyku sahnesi uygulandı', 'Sleep scene applied', ''],
  [-1, '23:21', 'guvenlik', 'kilit', 'Giriş kapısı kilitlendi', 'Front door locked', 'kilit'],
  [0, '02:14', 'guvenlik', 'sensor', 'Koridorda hareket, 18 saniye', 'Hallway motion, 18 seconds', 'hareket'],
  [
    0,
    '06:58',
    'otomasyon',
    'gunes',
    'Gün doğdu, yatak odası perdesi açıldı',
    'Sunrise, bedroom curtain opened',
    'perde-yatak'
  ],
  [0, '07:15', 'cihaz', 'mutfak', 'Kahve demlendi', 'Coffee brewed', 'kahve'],
  [
    0,
    '08:24',
    'guvenlik',
    'kilitacik',
    'Giriş kapısı yüz tanıma ile açıldı',
    'Front door opened by face recognition',
    'kilit'
  ],
  [0, '08:25', 'guvenlik', 'kilit', 'Giriş kapısı kilitlendi', 'Front door locked', 'kilit'],
  [
    0,
    '09:40',
    'enerji',
    'gunes',
    'Güneş, evin tüketimini karşılamaya başladı',
    'Solar now covers the whole house',
    'gunes'
  ],
  [
    0,
    '10:12',
    'cihaz',
    'temizlik',
    'Robot süpürge salonu bitirdi, 52 m²',
    'Robot vacuum finished the living room, 52 m²',
    'robot'
  ],
  [0, '11:36', 'guvenlik', 'zil', 'Kapı zili çaldı, kargo', 'Doorbell rang, a delivery', 'zil'],
  [0, '12:50', 'enerji', 'pil', 'Ev pili doldu', 'Home battery is full', 'gunes'],
  [0, '14:05', 'otomasyon', 'bakim', 'Toprak kurudu, çiçekler sulandı', 'Dry soil, plants watered', 'sulama'],
  [0, '15:28', 'cihaz', 'temizlik', 'Çamaşır yıkandı, 1.200 devir', 'Laundry washed at 1,200 rpm', 'camasir'],
  [0, '16:47', 'guvenlik', 'sensor', 'Koridorda hareket', 'Motion in the hallway', 'hareket'],
  [
    0,
    '17:49',
    'otomasyon',
    'ay',
    'Hava karardı, koridor ışığı yandı',
    'It got dark, hallway light turned on',
    'isik-koridor'
  ],
  [0, '19:30', 'cihaz', 'mutfak', 'Fırın 180 dereceye ulaştı', 'Oven reached 180 degrees', 'firin'],
  [
    0,
    '20:44',
    'guvenlik',
    'sensor',
    'Duman ve su sensörleri test edildi, sorun yok',
    'Smoke and leak sensors tested, all clear',
    'duman'
  ]
]
function ornekler() {
  const b = bugun()
  return ORNEK.map(([g, s, tur, i, tr, en, id]) => {
    const [sa, dk] = s.split(':')
    return { z: b + g * GUN + sa * 36e5 + dk * 6e4, tur, i, m: [tr, en], id }
  }).filter(k => k.z < Date.now())
}

// Kayıtları tarayıcıdan okur ve örnek akışla birleştirir
function oku() {
  let l = []
  try {
    l = JSON.parse(depo.oku(ANAHTAR, '[]'))
  } catch {
    /* bozuk kayıt */
  }
  // Gün değiştiyse örnek akış yeni güne göre tazelenir, gerçek kayıtlar kalır
  const gercek = l.filter(k => k.g && k.z > bugun() - GUN)
  return [...gercek, ...ornekler()].sort((a, c) => c.z - a.z)
}
let liste = oku(),
  sonGorulen = +depo.oku('ozd-gorulen', '0')
export const gunluk = () => liste
export const cihazGunlugu = id => liste.filter(k => k.id === id)

function sakla(k) {
  liste = [k, ...liste].slice(0, EN_COK)
  depo.yaz(ANAHTAR, JSON.stringify(liste.filter(x => x.g)))
  dinleyen.forEach(f => f(k))
}
// tur: cihaz | guvenlik | enerji | otomasyon | sahne. ey: bildirimdeki düğme { ad, git } ya da { ad, id, yama }
export function kaydet(tur, i, m, { id = '', ey, onemli = false } = {}) {
  const k = { z: Date.now(), tur, i, m, id, ey, onemli, g: 1 }
  // Aynı satır art arda gelirse tek satırda kalır
  if (liste[0]?.g && liste[0].m[0] === m[0] && k.z - liste[0].z < 4000) return
  sakla(k)
  yayinla('kayit', k)
}
export const gorulmeyen = () => liste.filter(k => k.g && k.onemli && k.z > sonGorulen).length
export const goruldu = () => {
  sonGorulen = Date.now()
  depo.yaz('ozd-gorulen', sonGorulen)
  dinleyen.forEach(f => f())
}

// --- Evdeki değişiklikleri cümleye çevirir ---
const IKON = {
  isik: 'isik',
  isik2: 'isik',
  perde: 'balkon',
  iklim: 'iklim',
  medya: 'medya',
  mutfak: 'mutfak',
  temizlik: 'temizlik',
  guvenlik: 'guvenlik',
  sensor: 'sensor',
  bakim: 'bakim',
  bahce: 'yaprak',
  enerji: 'enerji',
  konfor: 'konfor',
  asistan: 'mikrofon'
}
const kucukEn = s => s[0] + s.slice(1).toLowerCase()
// Bir değişikliği günlükte görünecek cümleye çevirir
function cumle(id, once, yama) {
  const c = CIHAZ[id],
    [tr, en] = [c.ad[0], kucukEn(c.ad[1])],
    i = IKON[c.tur] || 'esya'
  if ('kilitli' in yama && yama.kilitli !== once.kilitli)
    return yama.kilitli
      ? ['guvenlik', 'kilit', ['Giriş kapısı kilitlendi', 'Front door locked']]
      : [
          'guvenlik',
          'kilitacik',
          ['Giriş kapısı açıldı', 'Front door unlocked'],
          { onemli: true, ey: { ad: ['Kilitle', 'Lock'], id: 'kilit', yama: { kilitli: true } } }
        ]
  if (id === 'alarmpanel') {
    if (!('mod' in yama) || yama.mod === once.mod) return
    return [
      'guvenlik',
      'guvenlik',
      {
        evde: ['Alarm evde moduna geçti', 'Alarm set to home'],
        gece: ['Alarm gece moduna geçti', 'Alarm set to night'],
        disari: ['Alarm dışarıda moduna geçti', 'Alarm set to away']
      }[yama.mod]
    ]
  }
  if (yama._cal && id === 'zil')
    return [
      'guvenlik',
      'zil',
      ['Kapı zili çaldı', 'The doorbell rang'],
      { onemli: true, ey: { ad: ['Kapıyı gör', 'See the door'], git: 'takip/guvenlik' } }
    ]
  if (yama._yika) return ['cihaz', 'temizlik', ['Çamaşır yıkanıyor', 'Laundry started']]
  if (yama._brew) return ['cihaz', 'mutfak', ['Kahve hazırlanıyor', 'Coffee is brewing']]
  if (yama._su && id === 'sulama')
    return ['cihaz', 'yaprak', ['Balkon çiçekleri sulanıyor', 'Watering the balcony plants']]
  if (yama._test) return ['guvenlik', 'sensor', [`${tr} test edildi`, `${en} tested`]]
  if ('on' in yama && !!yama.on !== !!once.on)
    return [
      c.tur === 'guvenlik' || c.tur === 'sensor' ? 'guvenlik' : 'cihaz',
      i,
      yama.on ? [`${tr} açıldı`, `${en} turned on`] : [`${tr} kapandı`, `${en} turned off`]
    ]
  if (c.tur === 'perde' && 'acik' in yama && yama.acik > 0 !== once.acik > 0)
    return ['cihaz', i, yama.acik > 0 ? [`${tr} açıldı`, `${en} opened`] : [`${tr} kapandı`, `${en} closed`]]
}
dinle((t, id, ek) => {
  if (t === 'kayit') return sakla(id)
  if (t === 'sahne')
    return kaydet('sahne', MODLAR[id].ikon, [
      `${MODLAR[id].ad[0]} sahnesi uygulandı, ${ek.n} cihaz değişti`,
      `${MODLAR[id].ad[1]} scene applied, ${adet(ek.n, 'device')} changed`
    ])
  if (t === 'geri') return kaydet('sahne', 'dondur', ['Son değişiklik geri alındı', 'Last change undone'])
  if (t !== 'cihaz' || !ek?.yerel || ek.toplu || !CIHAZ[id]) return
  const c = cumle(id, ek.once, ek.yama)
  if (c) kaydet(c[0], c[1], c[2], { id, ...c[3] })
})

// "3 saattir açık": uygulama açılmadan önce açık olan cihazlara gün içinden bir saat verilir
CIHAZLAR.forEach((c, n) => {
  const s = durum[c.id]
  if (s.on && !s.acildi) s.acildi = Date.now() - (22 + ((n * 37) % 190)) * 6e4
})
