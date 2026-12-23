// Cihaz kataloğu: konum, tüketim ve kontrol şeması. Kontrol paneli bu şemadan üretilir.
export const ODALAR = {
  salon: { ad: ['Salon', 'Living Room'], kutu: [-12, -4, -5.5, 1], bas: [-5.3, 0.3, -11, -3.2], m2: 52 },
  mutfak: { ad: ['Mutfak', 'Kitchen'], kutu: [-4, 0, -5.5, 1], bas: [-3.2, 0.45, -0.6, -2.6], m2: 26 },
  yatak: {
    ad: ['Ebeveyn Yatak Odası', 'Main Bedroom'],
    kisa: ['Yatak Odası', 'Bedroom'],
    kutu: [0, 8, -8, 1],
    bas: [4.4, 0.2, 3.4, -5],
    m2: 72
  },
  banyo1: { ad: ['Ebeveyn Banyosu', 'En-suite Bathroom'], kutu: [8, 12, -8, -1.5], bas: [9.2, -6.2, 10.6, -2], m2: 26 },
  cocuk: { ad: ['Çocuk Odası', "Kids' Room"], kutu: [0, 8, 3, 8], bas: [3.4, 3.7, 5, 7.2], m2: 40 },
  calisma: {
    ad: ['Çalışma Odası', 'Study'],
    kisa: ['Çalışma', 'Study'],
    kutu: [-12, -4, 3, 8],
    bas: [-6, 3.8, -9.6, 5.8],
    m2: 40
  },
  banyo2: { ad: ['Genel Banyo', 'Guest Bathroom'], kutu: [-4, 0, 3, 8], bas: [-2, 3.6, -2, 7], m2: 20 },
  balkon: { ad: ['Balkon', 'Balcony'], kutu: [-12, 0, -8, -5.5], bas: [-2.6, -6.1, -8, -8.6], m2: 30 },
  koridor: {
    ad: ['Koridor ve Giriş', 'Hallway and Entrance'],
    kisa: ['Koridor', 'Hallway'],
    kutu: [-12, 8, 1, 3],
    bas: [2.2, 2, 8, 2],
    m2: 40
  }
}
// --- Kontrol kısaltmaları ---
const tog = (k, ad) => ({ t: 'tog', k, ad })
const sld = (k, ad, min, max, adim, birim = '') => ({ t: 'sld', k, ad, min, max, adim, birim })
const opt = (k, ad, sec) => ({ t: 'opt', k, ad, sec })
const act = (k, ad, mesaj, ek = {}) => ({ t: 'act', k, ad, mesaj, ...ek })
const renk = (k = 'renk') => ({ t: 'renk', k, ad: ['Renk', 'Colour'] })
const saat = (k, ad) => ({ t: 'saat', k, ad })
const bilgi = (ad, f) => ({ t: 'bilgi', ad, f })
const zaman = {
  t: 'opt',
  k: 'zaman',
  ad: ['Kapanma zamanlayıcısı', 'Sleep timer'],
  sec: [
    [0, ['Kapalı', 'Off']],
    [15, ['15 dk', '15 min']],
    [30, ['30 dk', '30 min']],
    [60, ['1 saat', '1 hour']]
  ]
}
const PAR = sld('bri', ['Parlaklık', 'Brightness'], 5, 100, 1, '%')
const SES = sld('ses', ['Ses', 'Volume'], 0, 100, 1, '%')
export const CIHAZLAR = []
export const CIHAZ = {}
// Evde duran ama akıllı olmayan eşyalar: 3D odada yerindedir, cihaz listesine ve uygulamaya girmez
const DEKOR = new Set([
  'yastik',
  'satranc',
  'bust',
  'cerceve',
  'tarti',
  'musluk',
  'meyve',
  'dolap-mutfak',
  'yatak',
  'makyaj',
  'kasa',
  'dolap',
  'sepet',
  'oyuncak',
  'tablet',
  'masa',
  'pc',
  'kitaplik',
  'yazici',
  'gurultu',
  'havluluk1',
  'havluluk2',
  'klozet1',
  'klozet2',
  'ordek',
  'ayakkabi',
  'foto'
])
export const ESYALAR = []
const D = (id, oda, tur, yapi, ad, yer, don, watt, durum, kontrol, ek = {}) => {
  const dekor = DEKOR.has(id)
  const cihaz = { id, oda, tur, yapi, ad, yer, don, watt: dekor ? 0 : watt, durum, kontrol, ...ek }
  ESYALAR.push(cihaz)
  if (!dekor) {
    CIHAZLAR.push(cihaz)
    CIHAZ[id] = cihaz
  }
}
const P = Math.PI,
  SAG = P / 2,
  SOL = -P / 2
// Ortak şablonlar. Aynı cihaz birden çok odada bulunduğu için adı odayla yazılır: "Salon Işığı", "Yatak Odası Kliması"
const yerAd = (oda, tr, en) => {
  const [t, e] = oda === 'calisma' ? ODALAR.calisma.ad : ODALAR[oda].kisa || ODALAR[oda].ad
  return [`${t} ${tr}`, `${e} ${en}`]
}
const GUNDUZ_ACIK = ['salon', 'mutfak', 'koridor'] // gündüz yalnızca bu odaların ışığı açıktır, hava kararınca diğerleri de yanar
// Bir odanın lambası
const isik = (oda, yer, bri = 70, tip = 'halka') =>
  D(
    'isik-' + oda,
    oda,
    'isik',
    'isik',
    yerAd(oda, 'Işığı', 'Light'),
    yer,
    0,
    48,
    { on: GUNDUZ_ACIK.includes(oda), bri, renk: '#ffd9a8', zaman: 0 },
    [
      PAR,
      renk(),
      opt(
        'renk',
        ['Işık sahnesi', 'Light scene'],
        [
          ['#ffd9a8', ['Sıcak', 'Warm']],
          ['#fff1dc', ['Doğal', 'Natural']],
          ['#dbe9ff', ['Soğuk', 'Cool']],
          ['#ff8a4c', ['Gün batımı', 'Sunset']]
        ]
      ),
      zaman
    ],
    { tip }
  )
// Bir odanın kliması
const klima = (id, oda, yer, don, isi) =>
  D(
    id,
    oda,
    'iklim',
    'klima',
    yerAd(oda, 'Kliması', 'AC'),
    yer,
    don,
    900,
    { on: false, isi, mod: 'sogut', fan: 2, yon: 40, zaman: 0 },
    [
      sld('isi', ['Hedef sıcaklık', 'Target temperature'], 16, 30, 0.5, '°C'),
      opt(
        'mod',
        ['Mod', 'Mode'],
        [
          ['sogut', ['Soğut', 'Cool']],
          ['isit', ['Isıt', 'Heat']],
          ['nem', ['Nem al', 'Dry']],
          ['uyku', ['Uyku', 'Sleep']]
        ]
      ),
      sld('fan', ['Fan hızı', 'Fan speed'], 1, 5, 1),
      sld('yon', ['Kanat açısı', 'Louver angle'], 0, 80, 5, '°'),
      zaman
    ]
  )
// Bir odanın perdesi
const perde = (id, oda, yer, gen) =>
  D(
    id,
    oda,
    'perde',
    'perde',
    yerAd(oda, 'Perdesi', 'Curtain'),
    yer,
    0,
    12,
    { acik: 85, kumas: 'tul', gunes: true },
    [
      sld('acik', ['Açıklık', 'Opening'], 0, 100, 1, '%'),
      opt(
        'acik',
        ['Hazır konum', 'Preset'],
        [
          [0, ['Kapat', 'Close']],
          [50, ['Yarım', 'Half']],
          [100, ['Aç', 'Open']]
        ]
      ),
      opt(
        'kumas',
        ['Kumaş', 'Fabric'],
        [
          ['tul', ['Tül', 'Sheer']],
          ['karart', ['Karartma', 'Blackout']]
        ]
      ),
      tog('gunes', ['Güneş doğunca aç', 'Open at sunrise'])
    ],
    { gen }
  )
// Bir odanın hava temizleyicisi
const temizleyici = (id, oda, yer) =>
  D(
    id,
    oda,
    'iklim',
    'temizleyici',
    yerAd(oda, 'Hava Temizleyicisi', 'Air Purifier'),
    yer,
    0,
    45,
    { on: true, hiz: 2, mod: 'oto', iyon: true, zaman: 0 },
    [
      bilgi(['Hava kalitesi (PM2.5)', 'Air quality (PM2.5)'], s => (s.on ? 14 - s.hiz * 2 : 21) + ' µg/m³'),
      sld('hiz', ['Fan hızı', 'Fan speed'], 1, 5, 1),
      opt(
        'mod',
        ['Mod', 'Mode'],
        [
          ['oto', ['Otomatik', 'Auto']],
          ['sessiz', ['Sessiz', 'Quiet']],
          ['polen', ['Polen', 'Pollen']]
        ]
      ),
      tog('iyon', ['İyonizer', 'Ioniser']),
      zaman
    ]
  )
// Islak hacimlerdeki su sensörü
const sizinti = (id, oda, yer) =>
  D(id, oda, 'sensor', 'sizinti', yerAd(oda, 'Su Sensörü', 'Leak Sensor'), yer, 0, 1, { on: true, vana: true }, [
    bilgi(['Durum', 'Status'], s =>
      s._test && Date.now() - s._test < 6000 ? ['Test: su algılandı', 'Test: water detected'] : ['Kuru', 'Dry']
    ),
    tog('vana', ['Sızıntıda vanayı kapat', 'Shut valve on leak']),
    act(
      '_test',
      ['Alarmı test et', 'Test alarm'],
      ['Test alarmı çalıştı, vana kapandı.', 'Test alarm fired, valve closed.']
    )
  ])
// Akıllı ayna
const ayna = (id, oda, yer, don) =>
  D(
    id,
    oda,
    'bakim',
    'ayna',
    yerAd(oda, 'Aynası', 'Mirror'),
    yer,
    don,
    35,
    { on: true, bri: 70, ekran: 'hava', bugu: true },
    [
      opt(
        'ekran',
        ['Aynada göster', 'Show on mirror'],
        [
          ['hava', ['Hava durumu', 'Weather']],
          ['takvim', ['Takvim', 'Calendar']],
          ['haber', ['Günün notu', 'Daily note']],
          ['yok', ['Sadece ayna', 'Mirror only']]
        ]
      ),
      PAR,
      tog('bugu', ['Buğu önleme', 'Anti-fog'])
    ]
  )
// Akıllı klozet
const klozet = (id, oda, yer, don) =>
  D(
    id,
    oda,
    'bakim',
    'klozet',
    ['Akıllı Klozet', 'Smart Toilet'],
    yer,
    don,
    60,
    { on: true, kapak: false, isit: 2, gece: true },
    [
      tog('kapak', ['Kapağı aç', 'Open lid']),
      sld('isit', ['Oturak ısıtma', 'Seat heating'], 0, 3, 1),
      tog('gece', ['Gece ışığı', 'Night light']),
      act('_sifon', ['Sifonu çek', 'Flush'], ['Eko sifon: 3 litre su kullanıldı.', 'Eco flush: 3 litres used.'])
    ]
  )
// Isıtmalı havluluk
const havluluk = (id, oda, yer, don) =>
  D(
    id,
    oda,
    'bakim',
    'havluluk',
    ['Isıtmalı Havluluk', 'Heated Towel Rail'],
    yer,
    don,
    120,
    { on: true, isi: 45, zaman: 0 },
    [
      sld('isi', ['Sıcaklık', 'Temperature'], 30, 60, 1, '°C'),
      act('_havlu', ['Havluyu al', 'Take the towel'], ['Sıcak havlu hazır.', 'Your warm towel is ready.']),
      zaman
    ]
  )
const fan = (id, oda, yer) =>
  D(id, oda, 'iklim', 'fan', yerAd(oda, 'Fanı', 'Fan'), yer, 0, 18, { on: true, hiz: 2, nem: 60 }, [
    sld('hiz', ['Hız', 'Speed'], 1, 5, 1),
    sld('nem', ['Nem eşiği', 'Humidity threshold'], 40, 80, 5, '%')
  ])

// --- SALON ---
D(
  'tv',
  'salon',
  'medya',
  'tv',
  ['Akıllı TV', 'Smart TV'],
  [-11.8, 1.62, -2.2],
  SAG,
  140,
  { on: true, app: 'belgesel', ses: 24, kaynak: 'uygulama', bri: 80, zaman: 0 },
  [
    opt(
      'app',
      ['Uygulama', 'App'],
      [
        ['belgesel', ['Belgesel', 'Nature']],
        ['film', ['Film', 'Movie']],
        ['muzik', ['Müzik', 'Music']],
        ['ev', ['Ev Paneli', 'Home Panel']]
      ]
    ),
    opt(
      'kaynak',
      ['Kaynak', 'Source'],
      [
        ['uygulama', ['Uygulamalar', 'Apps']],
        ['hdmi1', ['Oyun konsolu', 'Console']],
        ['hdmi2', ['Bilgisayar', 'Computer']]
      ]
    ),
    SES,
    sld('bri', ['Ekran parlaklığı', 'Screen brightness'], 10, 100, 1, '%'),
    zaman
  ]
)
D(
  'soundbar',
  'salon',
  'medya',
  'soundbar',
  ['Soundbar ve Oda Müziği', 'Soundbar and Room Audio'],
  [-11.72, 0.98, -2.2],
  SAG,
  45,
  { on: false, ses: 35, mod: 'muzik', oda: 'salon', parca: 0 },
  [
    opt(
      'mod',
      ['Ses modu', 'Sound mode'],
      [
        ['muzik', ['Müzik', 'Music']],
        ['sinema', ['Sinema', 'Cinema']],
        ['konusma', ['Konuşma', 'Voice']]
      ]
    ),
    SES,
    opt(
      'oda',
      ['Nerede çalsın', 'Play in'],
      [
        ['salon', ['Salon', 'Living room']],
        ['mutfak', ['Mutfak', 'Kitchen']],
        ['hepsi', ['Tüm ev', 'Whole house']]
      ]
    ),
    opt(
      'parca',
      ['Çalma listesi', 'Playlist'],
      [
        [0, ['Akşam piyanosu', 'Evening piano']],
        [1, ['Akdeniz caz', 'Mediterranean jazz']],
        [2, ['Yağmur sesi', 'Rain']]
      ]
    )
  ]
)
isik('salon', [-8.9, 3, -2.2], 70, 'avize')
perde('perde-salon', 'salon', [-8, 0, -5.28], 7.6)
klima('klima-salon', 'salon', [-4.1, 2.5, -4.5], SOL, 23)
temizleyici('temizleyici', 'salon', [-4.6, 0, -4.9])
D(
  'somine',
  'salon',
  'iklim',
  'somine',
  ['Akıllı Şömine', 'Smart Fireplace'],
  [-11.8, 0.42, -2.2],
  SAG,
  1200,
  { on: false, alev: 60, isi: 22, ses: true, zaman: 0 },
  [
    sld('alev', ['Alev yüksekliği', 'Flame height'], 10, 100, 1, '%'),
    sld('isi', ['Hedef sıcaklık', 'Target temperature'], 18, 28, 0.5, '°C'),
    tog('ses', ['Çıtırtı sesi', 'Crackle sound']),
    zaman
  ]
)
D(
  'robot',
  'salon',
  'temizlik',
  'robot',
  ['Robot Süpürge', 'Robot Vacuum'],
  [-6.4, 0, 0.3],
  0,
  55,
  { on: false, guc: 'normal', bolge: 'salon', sil: true },
  [
    { t: 'harita', k: 'bolge', ad: ['Temizlenecek oda', 'Room to clean'] },
    opt(
      'guc',
      ['Emiş gücü', 'Suction'],
      [
        ['sessiz', ['Sessiz', 'Quiet']],
        ['normal', ['Normal', 'Normal']],
        ['turbo', ['Turbo', 'Turbo']]
      ]
    ),
    tog('sil', ['Paspasla', 'Mop too']),
    act(
      '_eve',
      ['İstasyona dön', 'Return to dock'],
      ['Robot istasyonuna dönüyor.', 'Robot is returning to its dock.'],
      { yama: { on: false } }
    )
  ]
)
D(
  'termostat',
  'salon',
  'iklim',
  'termostat',
  ['Akıllı Termostat', 'Smart Thermostat'],
  [-4.1, 1.5, 0],
  SOL,
  6,
  { on: true, isi: 22, mod: 'oto' },
  [
    sld('isi', ['Ev sıcaklığı', 'Home temperature'], 14, 28, 0.5, '°C'),
    opt(
      'mod',
      ['Mod', 'Mode'],
      [
        ['oto', ['Otomatik', 'Auto']],
        ['isit', ['Isıt', 'Heat']],
        ['eko', ['Eko', 'Eco']]
      ]
    ),
    bilgi(['Ölçülen', 'Measured'], s => (s.isi - 0.4).toFixed(1) + ' °C')
  ]
)
D(
  'asistan',
  'salon',
  'asistan',
  'asistan',
  ['Sesli Asistan', 'Voice Assistant'],
  [-8.1, 0.56, -0.28],
  0,
  8,
  { on: true, ses: 45, sesi: 'defne' },
  [
    { t: 'komut', ad: ['Evle konuş', 'Talk to the house'] },
    SES,
    opt(
      'sesi',
      ['Asistan sesi', 'Assistant voice'],
      [
        ['defne', ['Defne', 'Defne']],
        ['marcus', ['Marcus', 'Marcus']]
      ]
    )
  ]
)
D(
  'cerceve',
  'salon',
  'medya',
  'cerceve',
  ['Dijital Tablo', 'Digital Art Frame'],
  [-8, 1.62, 0.9],
  P,
  20,
  { on: true, eser: 0, bri: 70 },
  [
    opt(
      'eser',
      ['Eser', 'Artwork'],
      [
        [0, ['Akdeniz', 'Mediterranean']],
        [1, ['Roma kemeri', 'Roman arch']],
        [2, ['Soyut bronz', 'Abstract bronze']],
        [3, ['Gece', 'Night']]
      ]
    ),
    PAR
  ]
)
D(
  'priz',
  'salon',
  'sensor',
  'priz',
  ['Akıllı Priz', 'Smart Plug'],
  [-11.9, 0.32, 0.35],
  SAG,
  25,
  { on: true, limit: 800, zaman: 0 },
  [
    bilgi(['Anlık tüketim', 'Live usage'], s => (s.on ? 25 : 0) + ' W'),
    sld('limit', ['Güç sınırı', 'Power limit'], 100, 2000, 100, ' W'),
    zaman
  ]
)
D(
  'yastik',
  'salon',
  'esya',
  'yastik',
  ['Koltuk Yastıkları', 'Sofa Cushions'],
  [-8.05, 0.42, -2.2],
  SOL,
  0,
  { duzen: true },
  [
    act(
      '_duzelt',
      ['Yastıkları düzelt', 'Tidy the cushions'],
      ['Yastıklar yerine oturdu.', 'Cushions are back in place.'],
      { yama: { duzen: true } }
    ),
    act('_dagit', ['Film keyfi (dağıt)', 'Movie mode (scatter)'], ['Rahatına bak.', 'Make yourself comfortable.'], {
      yama: { duzen: false }
    })
  ]
)
D('satranc', 'salon', 'esya', 'satranc', ['Satranç Takımı', 'Chess Set'], [-9.95, 0.375, -2.2], 0, 0, { hamle: 0 }, [
  bilgi(['Sıradaki hamle', 'Next move'], s => ['e2-e4', 'c7-c5', 'Af3', 'd7-d6'][s.hamle % 4]),
  act('hamle', ['Hamle yap', 'Make a move'], ['Hamle oynandı, sıra rakipte.', 'Move played, your opponent is up.'], {
    arttir: true
  }),
  act('_sifir', ['Tahtayı diz', 'Reset the board'], ['Taşlar yerine dizildi.', 'The pieces are back in place.'], {
    yama: { hamle: 0 }
  })
])
D('bust', 'salon', 'esya', 'bust', ['Mermer Büst', 'Marble Bust'], [-11.45, 0, -4.95], 0.9, 4, { on: false }, [
  tog('on', ['Müze ışığı', 'Gallery light']),
  bilgi(['Hikâyesi', 'Its story'], () => [
    'Büst, evin Roma çizgisini başlatan ilk parça.',
    'The bust is the piece that started the Roman theme.'
  ])
])

// --- MUTFAK ---
D(
  'kahve',
  'mutfak',
  'mutfak',
  'kahve',
  ['Kahve Makinesi', 'Coffee Machine'],
  [-0.36, 0.92, -0.2],
  SOL,
  1350,
  { on: true, cesit: 'latte', boy: 'orta', seker: 1, sicak: 92, sabah: true, saat: '07:15' },
  [
    opt(
      'cesit',
      ['Kahven', 'Your coffee'],
      [
        ['espresso', ['Espresso', 'Espresso']],
        ['latte', ['Latte', 'Latte']],
        ['americano', ['Americano', 'Americano']],
        ['kapucino', ['Cappuccino', 'Cappuccino']],
        ['turk', ['Türk kahvesi', 'Turkish coffee']]
      ]
    ),
    opt(
      'boy',
      ['Boy', 'Size'],
      [
        ['kucuk', ['Küçük', 'Small']],
        ['orta', ['Orta', 'Medium']],
        ['buyuk', ['Büyük', 'Large']]
      ]
    ),
    sld('seker', ['Şeker', 'Sugar'], 0, 4, 1),
    act('_brew', ['Kahveyi hazırla', 'Make my coffee'], ['Kahven hazırlanıyor.', 'Your coffee is on its way.'], {
      birincil: true,
      yama: { on: true }
    }),
    sld('sicak', ['Su sıcaklığı', 'Water temperature'], 80, 96, 1, '°C'),
    tog('sabah', ['Her sabah hazırla', 'Brew every morning']),
    saat('saat', ['Sabah saati', 'Morning time'])
  ],
  { baslik: ['Kahveni hazırla', 'Make your coffee'] }
)
D(
  'buzdolabi',
  'mutfak',
  'mutfak',
  'buzdolabi',
  ['Akıllı Buzdolabı', 'Smart Fridge'],
  [-0.4, 0, -4.95],
  SOL,
  110,
  { on: true, kapi: false, isi: 4, derin: -18, tatil: false, urunler: [], liste: [] },
  [
    tog('kapi', ['Kapıyı aç', 'Open the door']),
    { t: 'stok', ad: ['İçindekiler', 'What is inside'] },
    sld('isi', ['Soğutucu', 'Fridge'], 2, 8, 1, '°C'),
    sld('derin', ['Dondurucu', 'Freezer'], -24, -14, 1, '°C'),
    tog('tatil', ['Tatil modu', 'Vacation mode'])
  ]
)
D(
  'firin',
  'mutfak',
  'mutfak',
  'firin',
  ['Akıllı Fırın', 'Smart Oven'],
  [-0.36, 0, -4.05],
  SOL,
  2200,
  { on: false, isi: 180, mod: 'fan', tarif: 'kurabiye', kapi: false, zaman: 0 },
  [
    opt(
      'tarif',
      ['Tarif', 'Recipe'],
      [
        ['kurabiye', ['Kurabiye', 'Cookies']],
        ['lazanya', ['Lazanya', 'Lasagne']],
        ['ekmek', ['Ekşi mayalı ekmek', 'Sourdough']],
        ['balik', ['Levrek', 'Sea bass']]
      ]
    ),
    sld('isi', ['Sıcaklık', 'Temperature'], 50, 280, 10, '°C'),
    opt(
      'mod',
      ['Pişirme', 'Cooking mode'],
      [
        ['fan', ['Fanlı', 'Fan']],
        ['izgara', ['Izgara', 'Grill']],
        ['alt', ['Alt ısı', 'Bottom']]
      ]
    ),
    tog('kapi', ['Kapağı aç', 'Open door']),
    zaman
  ]
)
D(
  'bulasik',
  'mutfak',
  'mutfak',
  'bulasik',
  ['Bulaşık Makinesi', 'Dishwasher'],
  [-0.36, 0, -3.3],
  SOL,
  1100,
  { on: false, prog: 'eko', kapi: false, yarim: false },
  [
    opt(
      'prog',
      ['Program', 'Programme'],
      [
        ['eko', ['Eko 50°', 'Eco 50°']],
        ['hizli', ['Hızlı 30 dk', 'Quick 30 min']],
        ['yogun', ['Yoğun 70°', 'Intensive 70°']],
        ['cam', ['Cam', 'Glass']]
      ]
    ),
    tog('yarim', ['Yarım yük', 'Half load']),
    tog('kapi', ['Kapağı aç', 'Open door'])
  ]
)
D(
  'ocak',
  'mutfak',
  'mutfak',
  'ocak',
  ['İndüksiyon Ocak', 'Induction Hob'],
  [-0.36, 0.92, -1.2],
  SOL,
  1800,
  { on: false, g1: 6, g2: 0, g3: 3, g4: 0, kilit: true },
  [
    sld('g1', ['Ön sol göz', 'Front left'], 0, 9, 1),
    sld('g2', ['Ön sağ göz', 'Front right'], 0, 9, 1),
    sld('g3', ['Arka sol göz', 'Back left'], 0, 9, 1),
    sld('g4', ['Arka sağ göz', 'Back right'], 0, 9, 1),
    tog('kilit', ['Çocuk kilidi', 'Child lock'])
  ]
)
D(
  'aspirator',
  'mutfak',
  'mutfak',
  'aspirator',
  ['Aspiratör', 'Cooker Hood'],
  [-0.34, 1.75, -1.2],
  SOL,
  160,
  { on: false, hiz: 2, lamba: true, oto: true },
  [
    sld('hiz', ['Hız', 'Speed'], 1, 5, 1),
    tog('lamba', ['Ocak lambası', 'Hob light']),
    tog('oto', ['Ocakla birlikte çalış', 'Run with the hob'])
  ]
)
D(
  'tarti',
  'mutfak',
  'mutfak',
  'tarti',
  ['Akıllı Tartı', 'Smart Scale'],
  [-0.36, 0.92, 0.55],
  SOL,
  3,
  { on: true, birim: 'g', kisi: 4 },
  [
    bilgi(['Ölçülen', 'Reading'], s => (s.birim === 'g' ? '186 g' : '6,6 oz')),
    opt(
      'birim',
      ['Birim', 'Unit'],
      [
        ['g', ['Gram', 'Grams']],
        ['oz', ['Ons', 'Ounces']]
      ]
    ),
    sld('kisi', ['Tarifi kaç kişilik ölçekle', 'Scale recipe for'], 1, 10, 1)
  ]
)
D(
  'musluk',
  'mutfak',
  'mutfak',
  'musluk',
  ['Akıllı Musluk ve Su Arıtma', 'Smart Tap and Water Filter'],
  [-0.36, 0.92, -2.5],
  SOL,
  12,
  { on: false, isi: 24, miktar: 500 },
  [
    sld('isi', ['Su sıcaklığı', 'Water temperature'], 8, 95, 1, '°C'),
    opt(
      'miktar',
      ['Miktar', 'Amount'],
      [
        [200, ['Bardak', 'Glass']],
        [500, ['500 ml', '500 ml']],
        [1500, ['Tencere', 'Pot']]
      ]
    ),
    bilgi(['Filtre ömrü', 'Filter life'], () => '%72')
  ]
)
D(
  'duman',
  'mutfak',
  'sensor',
  'duman',
  ['Duman ve Gaz Dedektörü', 'Smoke and Gas Detector'],
  [-2, 2.98, -4.2],
  0,
  1,
  { on: true, gaz: true },
  [
    bilgi(['Durum', 'Status'], s =>
      s._test && Date.now() - s._test < 6000 ? ['Test alarmı', 'Test alarm'] : ['Hava temiz', 'Air is clear']
    ),
    tog('gaz', ['Gaz vanasını otomatik kes', 'Cut the gas automatically']),
    act('_test', ['Alarmı test et', 'Test alarm'], ['Test alarmı çalışıyor.', 'Test alarm is running.'])
  ]
)
sizinti('sizinti-mutfak', 'mutfak', [-0.82, 0, -2.5])
isik('mutfak', [-2, 3, -1.7], 80, 'sarkit')
D(
  'dolap-mutfak',
  'mutfak',
  'esya',
  'mutfakdolap',
  ['Mutfak Dolabı', 'Kitchen Cupboard'],
  [-0.26, 1.55, -2.75],
  SOL,
  0,
  { acik: false, raf: 1 },
  [
    tog('acik', ['Kapakları aç', 'Open the doors']),
    opt(
      'raf',
      ['Rafı indir', 'Lower a shelf'],
      [
        [0, ['Bardaklar', 'Glasses']],
        [1, ['Tabaklar', 'Plates']],
        [2, ['Baharat', 'Spices']]
      ]
    )
  ]
)
D('meyve', 'mutfak', 'esya', 'meyve', ['Meyve Kâsesi', 'Fruit Bowl'], [-2, 0.94, -2.1], 0, 0, { elma: 3 }, [
  bilgi(['Kalan elma', 'Apples left'], s => String(s.elma)),
  act('elma', ['Bir elma al', 'Take an apple'], ['Elma alındı, liste güncellendi.', 'Apple taken, list updated.'], {
    azalt: true
  }),
  act('_doldur', ['Kâseyi doldur', 'Refill the bowl'], ['Kâse doldu.', 'The bowl is full.'], { yama: { elma: 3 } })
])

// --- EBEVEYN YATAK ODASI ---
D(
  'yatak',
  'yatak',
  'konfor',
  'yatak',
  ['Akıllı Yatak', 'Smart Bed'],
  [1.25, 0, -4.6],
  SAG,
  85,
  { on: true, sert: 5, isit: 1, bas: 0, takip: true },
  [
    { t: 'uyku', ad: ['Dün gece', 'Last night'] },
    sld('sert', ['Sertlik', 'Firmness'], 1, 10, 1),
    sld('isit', ['Isıtma', 'Heating'], 0, 3, 1),
    sld('bas', ['Baş yüksekliği', 'Head elevation'], 0, 45, 1, '°'),
    tog('takip', ['Uyku takibi', 'Sleep tracking']),
    act('_duzelt', ['Yatağı topla', 'Make the bed'], ['Yatak toplandı.', 'The bed is made.'])
  ]
)
D(
  'basucu',
  'yatak',
  'isik2',
  'abajur',
  ['Başucu Lambası', 'Bedside Lamp'],
  [0.42, 0.7, -6.0],
  0,
  9,
  { on: true, bri: 50, renk: '#ffc48a', zaman: 0 },
  [PAR, renk(), zaman]
)
D(
  'alarm',
  'yatak',
  'konfor',
  'alarm',
  ['Gün Doğumu Alarmı', 'Sunrise Alarm'],
  [0.4, 0.7, -3.2],
  SAG,
  7,
  { on: false, saat: '07:00', ses: 'kus', sure: 20 },
  [
    saat('saat', ['Uyanma saati', 'Wake-up time']),
    sld('sure', ['Işık kaç dakikada açılsın', 'Light ramp'], 5, 45, 5, ' dk'),
    opt(
      'ses',
      ['Uyandırma sesi', 'Sound'],
      [
        ['kus', ['Kuşlar', 'Birds']],
        ['deniz', ['Deniz', 'Sea']],
        ['piyano', ['Piyano', 'Piano']]
      ]
    ),
    tog('on', ['Gün doğumunu şimdi göster', 'Preview sunrise'])
  ]
)
klima('klima-yatak', 'yatak', [0.1, 2.5, -1.2], SAG, 21)
perde('perde-yatak', 'yatak', [4, 0, -7.72], 7.5)
D(
  'makyaj',
  'yatak',
  'bakim',
  'makyaj',
  ['Makyaj Aynası', 'Vanity Mirror'],
  [7.6, 0, -0.25],
  SOL,
  22,
  { on: true, bri: 80, isi: 'gun' },
  [
    PAR,
    opt(
      'isi',
      ['Işık', 'Light'],
      [
        ['gun', ['Gün ışığı', 'Daylight']],
        ['aksam', ['Akşam', 'Evening']],
        ['ofis', ['Ofis', 'Office']]
      ]
    ),
    tog('on', ['Ayna ışığı', 'Mirror light'])
  ]
)
D('kasa', 'yatak', 'guvenlik', 'kasa', ['Akıllı Kasa', 'Smart Safe'], [1.2, 0.69, 0.68], P, 3, { kilitli: true }, [
  { t: 'kod', k: 'kilitli', ad: ['Kasa kodu (demo: 1923)', 'Safe code (demo: 1923)'], kod: '1923' },
  bilgi(['Son açılış', 'Last opened'], () => ['Dün 21.14', 'Yesterday 9:14 pm'])
])
D(
  'dolap',
  'yatak',
  'esya',
  'dolap',
  ['Giyinme Dolabı', 'Wardrobe'],
  [7.6, 0, -3.0],
  SOL,
  8,
  { acik: false, kirli: [], yikanan: [], utulu: [], kuru: [], secili: -1 },
  [{ t: 'dolap', ad: ['Kıyafetler', 'Clothes'] }]
)
D('sepet', 'yatak', 'esya', 'sepet', ['Kirli Sepeti', 'Laundry Basket'], [7.5, 0, -4.85], SOL, 0, {}, [
  { t: 'sepet', ad: ['Sepettekiler', 'In the basket'] }
])
isik('yatak', [4, 3, -3.6], 60, 'halka')

// --- ÇOCUK ODASI ---
D(
  'kamera-cocuk',
  'cocuk',
  'guvenlik',
  'bebekkamera',
  ['Çocuk Kamerası', 'Nursery Camera'],
  [7.8, 1.55, 3.5],
  SOL,
  5,
  { on: true, gece: true, ninni: false, yon: 0 },
  [
    { t: 'kamera', ad: ['Canlı görüntü', 'Live view'] },
    sld('yon', ['Kamerayı çevir', 'Pan'], -60, 60, 1, '°'),
    tog('gece', ['Gece görüşü', 'Night vision']),
    tog('ninni', ['Ninni çal', 'Play lullaby'])
  ]
)
D(
  'gecelamba',
  'cocuk',
  'isik2',
  'gecelamba',
  ['Gece Lambası', 'Night Light'],
  [0.42, 0.55, 5.45],
  0,
  5,
  { on: true, bri: 60, renk: '#ffb46b', masal: false, zaman: 0 },
  [PAR, renk(), tog('masal', ['Masal modu', 'Story mode']), zaman]
)
D(
  'sensor-cocuk',
  'cocuk',
  'sensor',
  'sensor',
  ['Sıcaklık ve Nem Sensörü', 'Climate Sensor'],
  [0.1, 1.5, 4.1],
  SAG,
  1,
  { on: true, alt: 20, ust: 25 },
  [
    bilgi(['Sıcaklık', 'Temperature'], () => '22,4 °C'),
    bilgi(['Nem', 'Humidity'], () => '%48'),
    sld('alt', ['Alt sınır', 'Low alert'], 16, 22, 1, '°C'),
    sld('ust', ['Üst sınır', 'High alert'], 23, 30, 1, '°C')
  ]
)
D(
  'oyuncak',
  'cocuk',
  'esya',
  'oyuncak',
  ['Akıllı Oyuncak Kutusu', 'Smart Toy Box'],
  [6.2, 0, 6.6],
  0,
  4,
  { toplu: false, sayac: 0 },
  [
    act(
      '_topla',
      ['Oyuncakları topla', 'Tidy the toys'],
      ['Bütün oyuncaklar kutuda.', 'All the toys are in the box.'],
      { birincil: true, yama: { toplu: true } }
    ),
    act('_dok', ['Tekrar oyna', 'Play again'], ['Oyun zamanı.', 'Play time.'], { yama: { toplu: false } }),
    bilgi(['Bugünkü yıldız', 'Stars today'], s => (s.toplu ? '★★★' : '★★☆'))
  ]
)
D(
  'tablet',
  'cocuk',
  'medya',
  'tablet',
  ['Tablet İstasyonu', 'Tablet Station'],
  [7.55, 0, 5.3],
  SOL,
  12,
  { on: true, sure: 45, icerik: 'ders' },
  [
    sld('sure', ['Günlük ekran süresi', 'Daily screen time'], 0, 120, 5, ' dk'),
    opt(
      'icerik',
      ['İzin verilen içerik', 'Allowed content'],
      [
        ['ders', ['Ders', 'Lessons']],
        ['cizim', ['Çizim', 'Drawing']],
        ['oyun', ['Oyun', 'Games']]
      ]
    ),
    bilgi(['Bugün kullanılan', 'Used today'], () => ['28 dakika', '28 minutes'])
  ]
)
temizleyici('temizleyici-cocuk', 'cocuk', [0.5, 0, 3.55])
isik('cocuk', [4, 3, 5.6], 65, 'bulut')

// --- ÇALIŞMA ODASI ---
D(
  'masa',
  'calisma',
  'konfor',
  'masa',
  ['Yükseklik Ayarlı Masa', 'Standing Desk'],
  [-4.5, 0, 5.6],
  SOL,
  30,
  { boy: 74, hatirlat: true },
  [
    sld('boy', ['Yükseklik', 'Height'], 65, 120, 1, ' cm'),
    opt(
      'boy',
      ['Hazır konum', 'Preset'],
      [
        [74, ['Otur', 'Sit']],
        [108, ['Ayakta', 'Stand']]
      ]
    ),
    tog('hatirlat', ['Saatte bir ayağa kaldır', 'Remind me to stand hourly'])
  ]
)
D(
  'masalamba',
  'calisma',
  'isik2',
  'masalamba',
  ['Masa Lambası', 'Desk Lamp'],
  [-4.4, 0.74, 4.85],
  SOL,
  10,
  { on: true, bri: 75, renk: '#fff1dc', mod: 'odak' },
  [
    opt(
      'mod',
      ['Mod', 'Mode'],
      [
        ['odak', ['Odak', 'Focus']],
        ['okuma', ['Okuma', 'Reading']],
        ['gece', ['Gece', 'Night']]
      ]
    ),
    PAR,
    renk()
  ]
)
D(
  'pc',
  'calisma',
  'medya',
  'pc',
  ['Bilgisayar', 'Computer'],
  [-4.42, 0.74, 5.6],
  SOL,
  180,
  { on: true, ekran: 'kod', odak: false },
  [
    opt(
      'ekran',
      ['Ekran', 'Display'],
      [
        ['kod', ['Kod', 'Code']],
        ['tasarim', ['Tasarım', 'Design']],
        ['ev', ['Ev paneli', 'Home panel']]
      ]
    ),
    tog('odak', ['Odak modu (bildirimleri sustur)', 'Focus mode (mute alerts)']),
    act('_uyan', ['Uyandır', 'Wake'], ['Bilgisayar uyandı.', 'The computer is awake.'], { yama: { on: true } })
  ]
)
D(
  'kitaplik',
  'calisma',
  'esya',
  'kitaplik',
  ['Akıllı Kitaplık', 'Smart Bookshelf'],
  [-11.66, 0, 5.5],
  SAG,
  14,
  { on: true, kitap: -1, sesli: false },
  [
    { t: 'kitap', ad: ['Bir kitap seç', 'Pick a book'] },
    tog('sesli', ['Sesli kitap olarak çal', 'Play as audiobook']),
    tog('on', ['Raf ışıkları', 'Shelf lights'])
  ]
)
D(
  'yazici',
  'calisma',
  'medya',
  'yazici',
  ['Yazıcı', 'Printer'],
  [-4.45, 0.69, 7.35],
  SOL,
  25,
  { on: true, kopya: 1, renkli: true },
  [
    sld('kopya', ['Kopya', 'Copies'], 1, 10, 1),
    tog('renkli', ['Renkli', 'Colour']),
    act('_yaz', ['Deneme sayfası yazdır', 'Print a test page'], ['Yazdırılıyor.', 'Printing.'], { birincil: true }),
    bilgi(['Mürekkep', 'Ink'], () => '%64')
  ]
)
D(
  'gurultu',
  'calisma',
  'konfor',
  'gurultu',
  ['Gürültü Engelleyici', 'Noise Canceller'],
  [-4.4, 0.74, 6.4],
  SOL,
  6,
  { on: false, ses: 40, tur_: 'beyaz' },
  [
    opt(
      'tur_',
      ['Arka plan sesi', 'Background sound'],
      [
        ['beyaz', ['Beyaz gürültü', 'White noise']],
        ['deniz', ['Deniz', 'Sea']],
        ['orman', ['Orman', 'Forest']]
      ]
    ),
    SES
  ]
)
isik('calisma', [-8, 3, 5.5], 65, 'halka')

// --- BANYO 1 ---
ayna('ayna1', 'banyo1', [10, 0, -1.62], P)
D(
  'dus',
  'banyo1',
  'bakim',
  'dus',
  ['Akıllı Duş', 'Smart Shower'],
  [11.22, 0, -3.4],
  SOL,
  20,
  { on: false, isi: 38, kisi: 'efe', buhar: false },
  [
    opt(
      'kisi',
      ['Kimin ayarı', 'Preset'],
      [
        ['efe', ['Profil 1, 38°', 'Profile 1, 38°']],
        ['anne', ['Profil 2, 40°', 'Profile 2, 40°']],
        ['baba', ['Profil 3, 36°', 'Profile 3, 36°']]
      ]
    ),
    sld('isi', ['Sıcaklık', 'Temperature'], 20, 44, 1, '°C'),
    tog('buhar', ['Buhar modu', 'Steam mode']),
    bilgi(['Su tüketimi', 'Water use'], s => (s.on ? '7,2 L/dk' : '0 L/dk'))
  ]
)
havluluk('havluluk1', 'banyo1', [8.1, 1.25, -4.75], SAG)
klozet('klozet1', 'banyo1', [8.1, 0, -3.1], SAG)
sizinti('sizinti-banyo1', 'banyo1', [10.2, 0, -4.4])
fan('fan1', 'banyo1', [9.2, 2.98, -5.6])
isik('banyo1', [10, 3, -4.6], 75, 'halka')

// --- BANYO 2 ---
ayna('ayna2', 'banyo2', [-3.88, 0, 4.9], SAG)
D(
  'camasir',
  'banyo2',
  'temizlik',
  'camasir',
  ['Çamaşır Makinesi', 'Washing Machine'],
  [-0.36, 0, 3.75],
  SOL,
  1900,
  { on: false, prog: 'renkli', isi: 40, devir: 1200 },
  [
    opt(
      'prog',
      ['Program', 'Programme'],
      [
        ['renkli', ['Renkli', 'Colours']],
        ['beyaz', ['Beyaz', 'Whites']],
        ['hassas', ['Hassas', 'Delicates']],
        ['hizli', ['Hızlı 15 dk', 'Quick 15 min']]
      ]
    ),
    sld('isi', ['Sıcaklık', 'Temperature'], 20, 90, 10, '°C'),
    sld('devir', ['Sıkma', 'Spin'], 400, 1600, 200, ' rpm'),
    act('_yika', ['Yıkamayı başlat', 'Start the wash'], ['Yıkama başladı.', 'The wash has started.'], {
      birincil: true,
      yama: { on: true }
    })
  ]
)
D(
  'kurutucu',
  'banyo2',
  'temizlik',
  'kurutucu',
  ['Kurutma Makinesi', 'Tumble Dryer'],
  [-0.36, 0, 4.42],
  SOL,
  1500,
  { on: false, prog: 'dolap', kir: true },
  [
    opt(
      'prog',
      ['Kuruluk', 'Dryness'],
      [
        ['dolap', ['Dolap kuru', 'Cupboard dry']],
        ['utu', ['Ütü kuru', 'Iron dry']],
        ['ekstra', ['Ekstra kuru', 'Extra dry']]
      ]
    ),
    tog('kir', ['Kırışık önleme', 'Anti-crease'])
  ]
)
klozet('klozet2', 'banyo2', [-0.1, 0, 5.75], SOL)
havluluk('havluluk2', 'banyo2', [-3.9, 1.25, 6.35], SAG)
D(
  'ordek',
  'banyo2',
  'esya',
  'kuvet',
  ['Küvet ve Ördek', 'Bathtub and Duck'],
  [-2, 0, 7.35],
  0,
  0,
  { on: false, isi: 37, kopuk: true },
  [
    tog('on', ['Küveti doldur', 'Fill the tub']),
    sld('isi', ['Su sıcaklığı', 'Water temperature'], 30, 42, 1, '°C'),
    tog('kopuk', ['Köpük', 'Bubbles']),
    act('_vak', ['Ördeği vakla', 'Quack the duck'], ['Vak.', 'Quack.'])
  ]
)
sizinti('sizinti-banyo2', 'banyo2', [-1.2, 0, 6.55])
fan('fan2', 'banyo2', [-2, 2.98, 4])
isik('banyo2', [-2, 3, 5.5], 75, 'halka')

// --- BALKON ---
D(
  'sulama',
  'balkon',
  'bahce',
  'sulama',
  ['Akıllı Saksı ve Sulama', 'Smart Planter'],
  [-10.6, 0, -7.35],
  0,
  6,
  { on: true, oto: true, nem: 45 },
  [
    bilgi(['Toprak nemi', 'Soil moisture'], s => '%' + (s._su && Date.now() - s._su < 3.6e6 ? 78 : 41)),
    act('_su', ['Şimdi sula', 'Water now'], ['Çiçekler sulanıyor.', 'Watering the plants.'], { birincil: true }),
    tog('oto', ['Otomatik sulama', 'Automatic watering']),
    sld('nem', ['Sulama eşiği', 'Watering threshold'], 20, 70, 5, '%')
  ]
)
D(
  'tente',
  'balkon',
  'perde',
  'tente',
  ['Motorlu Tente', 'Motorised Awning'],
  [-6, 2.78, -5.62],
  P,
  40,
  { acik: 30, ruzgar: true },
  [
    sld('acik', ['Açıklık', 'Extension'], 0, 100, 1, '%'),
    opt(
      'acik',
      ['Hazır konum', 'Preset'],
      [
        [0, ['Topla', 'Retract']],
        [100, ['Tam aç', 'Extend']]
      ]
    ),
    tog('ruzgar', ['Rüzgârda otomatik topla', 'Retract in wind'])
  ]
)
isik('balkon', [-6, 3, -6.75], 70, 'fener')
D(
  'istasyon',
  'balkon',
  'sensor',
  'istasyon',
  ['Hava İstasyonu', 'Weather Station'],
  [-0.7, 0, -7.6],
  0,
  2,
  { on: true },
  [
    { t: 'hava', ad: ['Manzaradaki hava', 'Weather in the view'] },
    bilgi(['Rüzgâr', 'Wind'], () => '11 km/h'),
    bilgi(['Nem', 'Humidity'], () => '%58')
  ]
)
D(
  'gunes',
  'balkon',
  'enerji',
  'gunes',
  ['Güneş Paneli', 'Solar Panel'],
  [-2.2, 0, -7.25],
  0,
  0,
  { on: true, aci: 35, batarya: true },
  [
    bilgi(['Anlık üretim', 'Live output'], s => Math.round(4200 * Math.cos((s.aci - 35) / 57)) + ' W'),
    sld('aci', ['Panel açısı', 'Panel angle'], 10, 70, 1, '°'),
    tog('batarya', ['Fazlasını bataryada sakla', 'Store surplus in the battery'])
  ]
)

// --- KORİDOR ---
D(
  'kilit',
  'koridor',
  'guvenlik',
  'kilit',
  ['Akıllı Kapı', 'Smart Door Lock'],
  [7.93, 0, 2],
  SOL,
  4,
  { on: true, kilitli: true, yuz: true, misafir: false },
  [
    { t: 'kilit', k: 'kilitli', ad: ['Kapı', 'Door'] },
    tog('yuz', ['Yüz tanıma', 'Face recognition']),
    tog('misafir', ['Misafir şifresi', 'Guest code']),
    bilgi(['Misafir kodu', 'Guest code'], s => (s.misafir ? '4 8 2 7' : ['Kapalı', 'Off']))
  ]
)
D(
  'zil',
  'koridor',
  'guvenlik',
  'zil',
  ['Görüntülü Kapı Zili', 'Video Doorbell'],
  [7.9, 1.45, 2.78],
  SOL,
  5,
  { on: true, ses: 60, sessiz: false },
  [
    { t: 'kamera', ad: ['Kapı önü', 'At the door'] },
    SES,
    tog('sessiz', ['Gece sessiz', 'Quiet at night']),
    act('_cal', ['Zili çal', 'Ring'], ['Zil çaldı: kapıda kargo var.', 'Ding dong: a parcel is at the door.'])
  ]
)
D(
  'kamera',
  'koridor',
  'guvenlik',
  'kamera',
  ['Güvenlik Kamerası', 'Security Camera'],
  [7.75, 2.72, 1.2],
  SOL,
  7,
  { on: true, yon: 0, kayit: 'hareket' },
  [
    { t: 'kamera', ad: ['Canlı görüntü', 'Live view'] },
    sld('yon', ['Çevir', 'Pan'], -60, 60, 1, '°'),
    opt(
      'kayit',
      ['Kayıt', 'Recording'],
      [
        ['hareket', ['Harekette', 'On motion']],
        ['surekli', ['Sürekli', 'Always']],
        ['yok', ['Kapalı', 'Off']]
      ]
    )
  ]
)
D(
  'hareket',
  'koridor',
  'sensor',
  'hareket',
  ['Hareket Sensörü', 'Motion Sensor'],
  [-3, 2.72, 1.1],
  0,
  1,
  { on: true, hassas: 6, isikac: true },
  [
    bilgi(['Son hareket', 'Last motion'], () => ['Az önce: sen', 'Just now: you']),
    sld('hassas', ['Hassasiyet', 'Sensitivity'], 1, 10, 1),
    tog('isikac', ['Gece harekette ışık aç', 'Light up on motion at night'])
  ]
)
D(
  'alarmpanel',
  'koridor',
  'guvenlik',
  'alarmpanel',
  ['Alarm Paneli', 'Alarm Panel'],
  [7.9, 1.45, 1.22],
  SOL,
  6,
  { on: false, mod: 'evde' },
  [
    opt(
      'mod',
      ['Koruma', 'Arm mode'],
      [
        ['evde', ['Evdeyim', 'Home']],
        ['gece', ['Gece', 'Night']],
        ['disari', ['Dışarıdayım', 'Away']]
      ]
    ),
    bilgi(['Kapı ve pencereler', 'Doors and windows'], () => ['Hepsi kapalı', 'All closed'])
  ]
)
D(
  'ayakkabi',
  'koridor',
  'esya',
  'ayakkabi',
  ['Akıllı Ayakkabılık', 'Smart Shoe Cabinet'],
  [6.4, 0, 1.27],
  0,
  18,
  { acik: false, uv: false, secim: 'spor' },
  [
    tog('acik', ['Kapakları aç', 'Open the doors']),
    opt(
      'secim',
      ['Bugün ne giysem', 'What to wear'],
      [
        ['spor', ['Spor', 'Trainers']],
        ['klasik', ['Klasik', 'Classic']],
        ['bot', ['Bot', 'Boots']]
      ]
    ),
    tog('uv', ['UV ile temizle', 'UV clean'])
  ]
)
D('foto', 'koridor', 'esya', 'foto', ['Duvar Saati', 'Wall Clock'], [2.2, 1.75, 2.9], P, 0, { gong: false }, [
  bilgi(['Saat', 'Time'], () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })),
  tog('gong', ['Saat başı çal', 'Chime on the hour'])
])
isik('koridor', [-1, 3, 2], 55, 'spot')

export const TURLER = {
  isik: ['Aydınlatma', 'Lighting'],
  iklim: ['İklim', 'Climate'],
  medya: ['Medya', 'Media'],
  mutfak: ['Mutfak', 'Kitchen'],
  guvenlik: ['Güvenlik', 'Security'],
  sensor: ['Sensör', 'Sensors'],
  temizlik: ['Temizlik', 'Cleaning'],
  konfor: ['Konfor', 'Comfort'],
  bakim: ['Banyo ve bakım', 'Bath and care'],
  esya: ['Diğer', 'Other']
}
export const turGrubu = t =>
  ({ isik2: 'isik', perde: 'konfor', asistan: 'medya', bahce: 'konfor', enerji: 'sensor' })[t] || t
// Dolaptaki kıyafetler (3D askılarla aynı sırada)
export const KIYAFET = [
  [['Lacivert ceket', 'Navy blazer'], '#1d2f4d', 'ceket'],
  [['Keten gömlek', 'Linen shirt'], '#efe6d6', 'gomlek'],
  [['Karamel kaban', 'Camel coat'], '#b07a45', 'kaban'],
  [['Beyaz tişört', 'White tee'], '#f7f5f0', 'tisort'],
  [['Bordo elbise', 'Burgundy dress'], '#6d2230', 'elbise'],
  [['Gri kazak', 'Grey jumper'], '#8d8f92', 'kazak'],
  [['Siyah pantolon', 'Black trousers'], '#23242a', 'pantolon'],
  [['Kot ceket', 'Denim jacket'], '#4a6a8c', 'ceket'],
  [['Zeytin gömlek', 'Olive shirt'], '#6f7350', 'gomlek']
]
export const KITAPLAR = [
  [['Kendime Düşünceler', 'Meditations'], 'Marcus Aurelius', '#7a3b1e'],
  [['Mimarlık Üzerine On Kitap', 'Ten Books on Architecture'], 'Vitruvius', '#1f3a5f'],
  [['Aeneis', 'The Aeneid'], 'Vergilius', '#8c6a2f'],
  [['Dönüşümler', 'Metamorphoses'], 'Ovidius', '#2f5347'],
  [['Germania', 'Germania'], 'Tacitus', '#5a2430']
]
export const URUNLER = [
  ['sut', ['Süt', 'Milk'], 2],
  ['yumurta', ['Yumurta', 'Eggs'], 9],
  ['peynir', ['Beyaz peynir', 'Feta'], 5],
  ['domates', ['Domates', 'Tomatoes'], 1],
  ['avokado', ['Avokado', 'Avocado'], 3],
  ['limon', ['Limon', 'Lemons'], 12],
  ['pasta', ['Havuçlu kek', 'Carrot cake'], 2],
  ['su', ['Maden suyu', 'Sparkling water'], 120]
]
