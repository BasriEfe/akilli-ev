// "Olursa yap" kuralları: cihazlar birbirini tetikler. Açık/kapalı bilgisi, son çalışma saati ve
// kullanıcının kendi yazdığı kurallar tarayıcıda saklanır.
import {
  durum,
  genel,
  genelAyarla,
  ayarla,
  dinle,
  olay,
  birlikte,
  sirayla,
  geriAl,
  modUygula,
  sonSahne,
  MODLAR
} from './store.js'
import { CIHAZ, CIHAZLAR } from './devices.js'
import { kaydet } from './gunluk.js'
import { gunesSaati } from './takip.js'
import { depo } from './i18n.js'

const oku = (k, v) => {
  try {
    return JSON.parse(depo.oku(k, v))
  } catch {
    return JSON.parse(v)
  }
}
const isiklar = (odalar, yama) => sirayla(odalar.map(o => ['isik-' + o, yama]))

const HAZIR = [
  {
    id: 'gece',
    ikon: 'ay',
    eger: ['Hava kararırsa', 'When it gets dark'],
    yap: ['Odaların ışığı sırayla yanar, kapı kilitlenir', 'Rooms light up one by one and the door locks'],
    bak: () => genel.gece,
    is: () => {
      ayarla('kilit', { kilitli: true })
      isiklar(['salon', 'mutfak', 'balkon', 'yatak', 'cocuk', 'koridor', 'calisma'], { on: true, bri: 62 })
    }
  },
  {
    id: 'gunduz',
    ikon: 'gunes',
    eger: ['Gün doğarsa', 'When the sun rises'],
    yap: ['Boş odaların ışığı söner, perdeler açılır', 'Lights in empty rooms go off and the curtains open'],
    bak: () => !genel.gece,
    is: () => {
      ayarla('perde-salon', { acik: 85 })
      ayarla('perde-yatak', { acik: 85 })
      isiklar(['calisma', 'cocuk', 'yatak', 'balkon', 'banyo1', 'banyo2'], { on: false })
    }
  },
  {
    id: 'yagmur',
    ikon: 'yagmur',
    eger: ['Yağmur başlarsa', 'If it starts to rain'],
    yap: ['Balkon tentesi toplanır, sulama durur', 'The awning rolls in and watering stops'],
    bak: () => genel.hava === 'yagmurlu',
    is: () => {
      ayarla('tente', { acik: 0 })
      ayarla('sulama', { on: false })
    }
  },
  {
    id: 'film',
    ikon: 'film',
    eger: ['TV film açarsa', 'If the TV plays a movie'],
    yap: ['Salon perdesi kapanır, ışık yüzde 15 olur', 'The curtain closes, lights drop to 15 percent'],
    bak: () => durum.tv.on && durum.tv.app === 'film',
    is: () => {
      ayarla('perde-salon', { acik: 0 })
      ayarla('isik-salon', { on: true, bri: 15 })
    }
  },
  {
    id: 'kapi',
    ikon: 'kapi',
    eger: ['Giriş kapısı açılırsa', 'If the front door unlocks'],
    yap: ['Koridorun ışığı yanar', 'The hallway light turns on'],
    bak: () => !durum.kilit.kilitli,
    is: () => {
      ayarla('isik-koridor', { on: true, bri: 90 })
      ayarla('asistan', { on: true })
    }
  },
  {
    id: 'cikis',
    ikon: 'enerji',
    eger: ['Evde kimse kalmazsa', 'If nobody is home'],
    yap: ['Bekleyen prizler kesilir, robot temizler', 'Standby plugs cut off and the robot cleans'],
    bak: () => durum.alarmpanel.mod === 'disari',
    is: () => {
      ayarla('priz', { on: false })
      ayarla('robot', { on: true })
    }
  },
  {
    id: 'nem',
    ikon: 'bakim',
    eger: ['Duş açılırsa', 'If the shower runs'],
    yap: ['Banyo fanı hızlanır, ayna buğu önler', 'The fan speeds up and the mirror stays clear'],
    bak: () => durum.dus.on,
    is: () => {
      ayarla('fan1', { on: true, hiz: 5 })
      ayarla('ayna1', { bugu: true })
    }
  }
]

// --- Kullanıcının kendi kuralları ---
export const KOSUL = {
  gece: { ad: ['Hava kararırsa', 'When it gets dark'], ikon: 'ay', bak: () => genel.gece },
  gunduz: { ad: ['Gün doğarsa', 'When the sun rises'], ikon: 'gunes', bak: () => !genel.gece },
  yagmur: { ad: ['Yağmur başlarsa', 'If it starts to rain'], ikon: 'yagmur', bak: () => genel.hava === 'yagmurlu' },
  kapi: { ad: ['Giriş kapısı açılırsa', 'If the front door unlocks'], ikon: 'kapi', bak: () => !durum.kilit.kilitli },
  zil: {
    ad: ['Kapı zili çalarsa', 'If the doorbell rings'],
    ikon: 'zil',
    bak: () => Date.now() - (durum.zil._cal || 0) < 2500
  },
  cikis: {
    ad: ['Evden çıkılırsa', 'If everyone leaves'],
    ikon: 'guvenlik',
    bak: () => durum.alarmpanel.mod === 'disari'
  },
  tv: { ad: ['TV açılırsa', 'If the TV turns on'], ikon: 'medya', bak: () => durum.tv.on },
  saat: { ad: ['Saat gelince', 'At a set time'], ikon: 'saat', saatli: true }
}
let ozel = oku('ozd-kural-ozel', '[]')
// Kullanıcının seçtiği koşul ve sonucu çalışabilir bir kurala çevirir
const cevir = k => {
  const q = KOSUL[k.kosul],
    c = CIHAZ[k.hedef],
    m = MODLAR[k.hedef]
  return {
    id: k.id,
    ozel: true,
    ikon: q.ikon,
    eger: q.saatli ? [`Saat ${k.saat} olunca`, `At ${k.saat}`] : q.ad,
    yap: m
      ? [`${m.ad[0]} sahnesi başlar`, `The ${m.ad[1]} scene starts`]
      : [`${c.ad[0]} ${k.ac ? 'açılır' : 'kapanır'}`, `${c.ad[1]} turns ${k.ac ? 'on' : 'off'}`],
    bak: q.saatli ? () => new Date().toTimeString().slice(0, 5) === k.saat : q.bak,
    is: () => (m ? modUygula(k.hedef) : ayarla(k.hedef, c.tur === 'perde' ? { acik: k.ac ? 100 : 0 } : { on: k.ac }))
  }
}
export const KURALLAR = [
  ...HAZIR,
  ...ozel.filter(k => KOSUL[k.kosul] && (CIHAZ[k.hedef] || MODLAR[k.hedef])).map(cevir)
]
export const HEDEFLER = CIHAZLAR.filter(
  c => ('on' in c.durum && !['sensor', 'guvenlik', 'asistan', 'enerji'].includes(c.tur)) || c.tur === 'perde'
)
// Yeni kuralı listeye ekler ve kaydeder
export function kuralEkle(k) {
  k = { ...k, id: 'o' + Date.now() }
  ozel.push(k)
  depo.yaz('ozd-kural-ozel', JSON.stringify(ozel))
  const y = cevir(k)
  KURALLAR.push(y)
  once[y.id] = !!y.bak()
  kaydet('otomasyon', y.ikon, [
    `Yeni kural: ${y.eger[0].toLocaleLowerCase('tr')} ${y.yap[0].toLocaleLowerCase('tr')}`,
    `New rule: ${y.eger[1].toLowerCase()}, ${y.yap[1].toLowerCase()}`
  ])
  return y
}
export function kuralSil(id) {
  ozel = ozel.filter(k => k.id !== id)
  depo.yaz('ozd-kural-ozel', JSON.stringify(ozel))
  const i = KURALLAR.findIndex(k => k.id === id)
  if (i >= 0) KURALLAR.splice(i, 1)
}

// --- Açık/kapalı ve son çalışma ---
let kapali = oku('ozd-kural', '[]')
const sonlar = oku('ozd-kural-son', '{}')
export const kuralAcik = id => !kapali.includes(id)
export const kuralSon = id => sonlar[id]
export function kuralSec(id, v) {
  kapali = kapali.filter(k => k !== id)
  if (!v) kapali.push(id)
  depo.yaz('ozd-kural', JSON.stringify(kapali))
}
// Kuralı uygular, günlüğe yazar ve geri al düğmeli bildirim çıkarır
export function calistir(k) {
  // Kuralı bir sahne tetiklediyse ikisi birlikte geri alınır, ayrıca bildirim çıkmaz
  const sahne = sonSahne && !sonSahne.bitti && Date.now() - sonSahne.z < 2500 ? sonSahne : null
  const kayit = birlikte(() => k.is(), sahne)
  sonlar[k.id] = Date.now()
  depo.yaz('ozd-kural-son', JSON.stringify(sonlar))
  const m = [`${k.eger[0]}: ${k.yap[0].toLocaleLowerCase('tr')}`, `${k.eger[1]}: ${k.yap[1].toLowerCase()}`]
  kaydet('otomasyon', k.ikon, m)
  if (!sahne)
    olay(
      m.map(x => x + '.'),
      { ad: ['Geri al', 'Undo'], yap: () => geriAl(kayit) }
    )
}

// Koşul yanlıştan doğruya geçtiği anda kural çalışır. Sahnenin kendi ışık düzenini bozmamak için
// sahneden hemen sonra gün ve gece kuralları atlanır
const once = Object.fromEntries(KURALLAR.map(k => [k.id, !!k.bak()]))
// Koşulu yeni gerçekleşen kuralları bulup çalıştırır
function tara() {
  for (const k of [...KURALLAR]) {
    const v = !!k.bak()
    if (v === once[k.id]) continue
    once[k.id] = v
    if (
      !v ||
      !kuralAcik(k.id) ||
      document.hidden ||
      ((k.id === 'gece' || k.id === 'gunduz') && Date.now() - Math.max(genel.modZ, genel.geriZ || 0) < 1500)
    )
      continue
    setTimeout(() => calistir(k), 500)
  }
}
dinle(t => {
  if (t === 'cihaz' || t === 'genel') tara()
})
setInterval(tara, 5000)

// Ayarlardaki "gün batımında geceye geç": Antalya'nın gün doğumu ve gün batımına göre
export function otoGece() {
  if (depo.oku('ozd-oto-gece', '') !== '1') return
  const s = gunesSaati(),
    t = new Date(),
    simdi = t.getHours() + t.getMinutes() / 60,
    gece = simdi < s.dogus || simdi >= s.batis
  if (gece !== genel.gece) genelAyarla({ gece })
}
otoGece()
setInterval(otoGece, 60000)
