// Sesli asistan: yazılan ya da söylenen cümleyi evin komutlarına çevirir
import { T, dil } from '../core/i18n.js'
import { CIHAZLAR, ODALAR } from '../core/devices.js'
import { durum, ayarla, genelAyarla, modUygula, MODLAR, guce, eylem, toplamGuc } from '../core/store.js'
import { sayi } from '../core/i18n.js'
const sade = s =>
  s
    .toLocaleLowerCase('tr')
    .replace(/[ışğüöçâîû]/g, h => 'isguocaiu'['ışğüöçâîû'.indexOf(h)])
    .replace(/i̇/g, 'i')
const ODA = {
  salon: /salon|living/,
  mutfak: /mutfa|kitchen/,
  banyo1: /ebeveyn ban|en-?suite/,
  yatak: /yatak od|bedroom|ebeveyn/,
  cocuk: /cocuk|kids|child/,
  calisma: /calisma|kutuphane|study|library|office/,
  banyo2: /banyo|bathroom/,
  balkon: /balkon|balcon/,
  koridor: /koridor|giris|antre|hall|entranc/
}
const MOD = {
  sabah: /sabah|gunaydin|morning/,
  film: /film|sinema|movie/,
  cikis: /ciktim|cikiyorum|evden cik|away|leaving/,
  uyku: /uyku|uyuyor|iyi geceler|sleep|good night/,
  misafir: /misafir|guest/,
  tatil: /tatil|vacation|holiday/
}
// Yazılan ya da söylenen cümleden ne istendiğini bulur ve uygular
export function komut(metin) {
  const m = sade(metin),
    ac = /\bac|yak|baslat|calistir|\bon\b|open|start|turn on|doldur|hazirla|make/.test(m),
    kapa = /kapa|sondur|durdur|\boff\b|close|stop/.test(m),
    oda = Object.keys(ODA).find(o => ODA[o].test(m)),
    say = +(m.match(/\d+/)?.[0] ?? NaN),
    hepsi = f =>
      CIHAZLAR.filter(c => f(c) && (!oda || c.oda === oda)).forEach(c =>
        ayarla(c.id, c.tur === 'perde' ? { acik: kapa ? 0 : 100 } : { on: !kapa })
      )
  for (const k in MOD)
    if (MOD[k].test(m) && (/mod|mode/.test(m) || (!ac && !kapa))) {
      modUygula(k)
      return [
        `${MODLAR[k].ad[0]} sahnesi hazır. ${MODLAR[k].aciklama[0]}`,
        `${MODLAR[k].ad[1]} scene is set. ${MODLAR[k].aciklama[1]}`
      ]
    }
  const od = oda ? [ODALAR[oda].ad[0], ODALAR[oda].ad[1]] : ['Ev', 'The house']
  if (/isik|lamba|light|lamp/.test(m)) {
    if (!isNaN(say)) {
      CIHAZLAR.filter(c => c.tur === 'isik' && (!oda || c.oda === oda)).forEach(c =>
        ayarla(c.id, { on: say > 0, bri: Math.max(5, Math.min(100, say)) })
      )
      return [`${od[0]}: ışıklar %${say}.`, `${od[1]}: lights at ${say}%.`]
    }
    hepsi(c => c.tur === 'isik' || c.tur === 'isik2')
    return kapa
      ? [`${od[0]}: ışıklar kapandı.`, `${od[1]}: lights are off.`]
      : [`${od[0]}: ışıklar açıldı.`, `${od[1]}: lights are on.`]
  }
  if (/perde|curtain|tente|awning/.test(m)) {
    hepsi(c => c.tur === 'perde')
    return kapa ? ['Perdeler kapanıyor.', 'Closing the curtains.'] : ['Perdeler açılıyor.', 'Opening the curtains.']
  }
  if (/kahve|coffee/.test(m)) {
    const c = CIHAZLAR.find(c => c.id === 'kahve').kontrol.find(k => k.k === '_brew')
    const t = { espresso: /espresso/, latte: /latte/, americano: /americano/, kapucino: /cappuc|kapuc/, turk: /turk/ }
    const b = Object.keys(t).find(k => t[k].test(m))
    if (b) ayarla('kahve', { cesit: b })
    ayarla('kahve', { on: true, [c.k]: Date.now() })
    return ['Kahve hazırlanıyor.', 'Coffee is brewing.']
  }
  if (/camasir|laundry|wash/.test(m)) {
    ayarla('camasir', { on: true, _yika: Date.now() })
    return ['Çamaşır makinesi çalışıyor.', 'The washing machine is running.']
  }
  if (/derece|sicaklik|termostat|degree|temperat|isit/.test(m)) {
    if (isNaN(say))
      return [`Ev şu anda ${sayi(durum.termostat.isi, 1)} derece.`, `The house is at ${durum.termostat.isi} degrees.`]
    ayarla('termostat', { on: true, isi: Math.max(14, Math.min(28, say)) })
    return [`Termostat ${say} dereceye ayarlandı.`, `Thermostat set to ${say} degrees.`]
  }
  if (/hava|weather/.test(m)) {
    const h = /yagmur|rain/.test(m)
      ? 'yagmurlu'
      : /bulut|cloud/.test(m)
        ? 'bulutlu'
        : /gunes|acik|sun/.test(m)
          ? 'gunesli'
          : null
    if (h) {
      genelAyarla({ hava: h })
      return [
        { yagmurlu: 'Yağmur başlıyor.', bulutlu: 'Bulutlar geliyor.', gunesli: 'Hava açılıyor.' }[h],
        { yagmurlu: 'Here comes the rain.', bulutlu: 'Clouds are rolling in.', gunesli: 'The sky is clearing.' }[h]
      ]
    }
    return [
      'Balkondaki istasyona göre 24 derece, rüzgâr 11 km/h.',
      'The balcony station reads 24 degrees, wind 11 km/h.'
    ]
  }
  for (const [r, id, tr, en] of [
    [/televizyon|\btv\b/, 'tv', 'Televizyon', 'The TV'],
    [/somine|fireplace/, 'somine', 'Şömine', 'The fireplace'],
    [/supurge|robot|vacuum/, 'robot', 'Robot süpürge', 'The robot vacuum'],
    [/muzik|music|soundbar/, 'soundbar', 'Müzik', 'Music'],
    [/klima|air con/, 'klima-salon', 'Klima', 'The air conditioner'],
    [/firin|oven/, 'firin', 'Fırın', 'The oven'],
    [/dus\b|shower/, 'dus', 'Duş', 'The shower'],
    [/alarm/, 'alarmpanel', 'Alarm', 'The alarm']
  ])
    if (r.test(m)) {
      guce(id, !kapa)
      return kapa ? [`${tr} kapandı.`, `${en} is off.`] : [`${tr} çalışıyor.`, `${en} is on.`]
    }
  if (/kapi|kilit|door|lock/.test(m)) {
    const k = (/kilitle|\block/.test(m) && !/unlock/.test(m)) || kapa
    ayarla('kilit', k ? { kilitli: true } : { kilitli: false, _ac: Date.now() })
    return k ? ['Kapı kilitlendi.', 'The door is locked.'] : ['Kapı açıldı.', 'The door is open.']
  }
  if (/gece|night|dark/.test(m)) {
    genelAyarla({ gece: true })
    return ['Güneş batıyor, gece moduna geçtim.', 'The sun is setting, switching to night.']
  }
  if (/gunduz|\bgun\b|day/.test(m)) {
    genelAyarla({ gece: false })
    return ['Güneş doğuyor, gündüz moduna geçtim.', 'The sun is rising, switching to day.']
  }
  if (/enerji|tuketim|elektrik|energy|power/.test(m))
    return [
      `Ev şu anda ${sayi(toplamGuc())} watt çekiyor.`,
      `The house is drawing ${sayi(toplamGuc())} watts right now.`
    ]
  if (/sula|cicek|water/.test(m)) {
    ayarla('sulama', { on: true, _su: Date.now() })
    return ['Balkondaki çiçekler sulanıyor.', 'Watering the balcony flowers.']
  }
  if (oda) {
    dispatchEvent(new CustomEvent('ozd-oda', { detail: oda }))
    return [
      `${od[0]} odasına bakalım.`
        .replace('Odası odasına', 'Odasına')
        .replace('Salon odasına', 'Salona')
        .replace('Mutfak odasına', 'Mutfağa')
        .replace('Balkon odasına', 'Balkona'),
      `Let us look at the ${od[1].toLowerCase()}.`
    ]
  }
  if (/merhaba|selam|hello|\bhi\b/.test(m))
    return ['Merhaba, ben Defne. Ne yapmamı istersin?', 'Hello, I am Defne. What can I do for you?']
  if (/tesekkur|sag ol|thank/.test(m)) return ['Rica ederim.', 'You are welcome.']
  return [
    'Bunu anlamadım. "Işıkları kapat" ya da "Kahve hazırla" diyebilirsin.',
    'I did not get that. Try "Turn off the lights" or "Make coffee".'
  ]
}
export const ONERI = [
  ['Işıkları kapat', 'Turn off the lights'],
  ['Kahve hazırla', 'Make coffee'],
  ['Film gecesi modu', 'Movie mode'],
  ['Salon perdesini kapat', 'Close the living room curtains'],
  ['Ev kaç watt çekiyor, enerji', 'How much power are we using'],
  ['Yağmurlu hava', 'Rainy weather']
]
// Konuşma tanıma destekleniyorsa mikrofonu kullanır
const Tani = window.SpeechRecognition || window.webkitSpeechRecognition
export const mikVar = !!Tani
// Mikrofondan dinler. Tarayıcı ses tanımayı desteklemiyorsa boş döner
export function dinle({ yaz, bitti }) {
  if (!Tani) return null
  const r = new Tani()
  r.lang = dil === 'en' ? 'en-US' : 'tr-TR'
  r.interimResults = true
  ayarla('asistan', { _dinle: Date.now() })
  r.onresult = e => {
    const s = [...e.results].map(x => x[0].transcript).join(' ')
    yaz(s, e.results[e.results.length - 1].isFinal)
  }
  r.onerror = e => bitti(e.error)
  r.onend = () => bitti()
  try {
    r.start()
  } catch {
    bitti('hata')
  }
  return r
}
// Yanıtı tarayıcının sesiyle okur
export const seslendir = m => {
  try {
    const s = new SpeechSynthesisUtterance(T(m))
    s.lang = dil === 'en' ? 'en-US' : 'tr-TR'
    s.rate = 1.02
    speechSynthesis.cancel()
    speechSynthesis.speak(s)
  } catch {
    /* destek yok */
  }
}
