// Photoshop dosyalarındaki bütün katmanlar burada yazılıdır.
// Her satır bir katman: [adı, türü, sayfadaki yeri, ek ayar]. Listede üstte olan, Katmanlar panelinde de üsttedir.
// Adlar kısa, küçük harfli ve Türkçe karaktersizdir: baslik, aciklama, buton, gorsel, golge, zemin.
// Numara kullanılmaz, benzer katmanlar içeriğiyle ayrılır (buton ac, buton indir). Zemin her zaman en alttadır.

// Oda ve cihazların kısa adları
const ODA_AD = {
  salon: 'salon',
  mutfak: 'mutfak',
  yatak: 'yatak odasi',
  banyo1: 'ebeveyn banyo',
  cocuk: 'cocuk odasi',
  calisma: 'calisma odasi',
  banyo2: 'genel banyo',
  balkon: 'balkon',
  koridor: 'koridor'
}
const CIHAZ_AD = {
  temizleyici: 'hava temizleyici',
  robot: 'robot supurge',
  kahve: 'kahve makinesi',
  bulasik: 'bulasik makinesi',
  duman: 'duman dedektoru',
  sizinti: 'su sensoru',
  basucu: 'basucu lambasi',
  gecelamba: 'gece lambasi',
  masalamba: 'masa lambasi',
  sensor: 'nem sensoru',
  camasir: 'camasir makinesi',
  kurutucu: 'kurutma makinesi',
  sulama: 'saksi',
  istasyon: 'hava istasyonu',
  gunes: 'gunes paneli',
  kilit: 'kapi',
  zil: 'kapi zili',
  hareket: 'hareket sensoru',
  alarmpanel: 'alarm paneli'
}
const ODA = `e => (${JSON.stringify(ODA_AD)})[e.id || e.closest('[href]').getAttribute('href').split('#')[1]]`
// isik-salon ve isik-mutfak kendi oda grubunda yalnızca "isik" olur
const CIHAZ = `e => {
  const k = (e.dataset.id || e.src.split('/').pop().split('.')[0]).replace(/-?(salon|mutfak|yatak|cocuk|calisma|banyo[12]|balkon|koridor|[12])$/, '')
  return (${JSON.stringify(CIHAZ_AD)})[k] || k
}`

// Akıllı nesnelerin dosya adları: düğmede üstündeki yazı, cihaz kartında cihazın kimliği
const DUGME = { anahtar: `e => 'buton ' + e.innerText` }
const CIHAZ_DOSYA = `e => 'cihaz ' + e.dataset.id.replace(/-?(banyo)?1$/, ' ebeveyn').replace(/-?(banyo)?2$/, ' genel')`
const ANAHTAR = {
  anahtar: `e => 'anahtar ' + (e.matches('[aria-checked=true],[aria-pressed=true]') ? 'acik' : 'kapali')`,
  ic: [
    ['dugme', 'kutu', 'i', { sahte: '::after' }],
    ['zemin', 'kutu', 'i']
  ]
}
const YAZI_ZEMIN = [
  ['yazi', 'yazi'],
  ['zemin', 'kutu']
]
// Hover: düğmenin üstüne gelince dolan bronz renk
const HOVER = [
  ['yazi', 'yazi'],
  ['ikon', 'ikon', '.', { istege: true }],
  ['zemin', 'kutu', '.', { renkten: '::before' }]
]
const TELEFON = {
  tasan: 6,
  ic: [
    ['kamera', 'kutu', '.tel-ada'],
    ['ekran', 'resim', '.tel-ekran'],
    [
      'cerceve',
      'resim',
      '.',
      {
        haric: '.tel-ekran, .tel-ada',
        duz: true,
        tasan: 6,
        css: 'html.yk .tel.yk-sec { box-shadow: 0 0 0 2px #8f7a60, inset 0 0 0 3px #0a0908 !important }'
      }
    ]
  ]
}
// Uygulama sayfasında telefonun arkasındaki kemer
const KEMER = ad => [ad, 'gecis', '^.u-tel', { sahte: '::before' }]
// Sayfanın üstünde yüzen sesli asistan düğmesi, ilk bölümün grubunda durur
const ASISTAN = [
  'asistan',
  'nesne',
  '^#btn-asistan',
  {
    istege: true,
    ic: [
      ['ikon', 'ikon'],
      ['zemin', 'kutu']
    ]
  }
]

export const MENU = {
  ad: 'menu',
  sec: '#ust',
  y: 0,
  sabit: true,
  katmanlar: [
    [
      'logo',
      'nesne',
      'a.marka',
      {
        ic: [
          ['yazi', 'yazi'],
          ['cati', 'ikon', '.s-a, .s-b, .s-b path'],
          ['kemer', 'ikon', '.s-c'],
          ['kapi', 'ikon', '.s-d']
        ]
      }
    ],
    ['linkler', 'yazi', 'nav.menu a'],
    ['secili', 'kutu', 'nav.menu a[aria-current]', { sahte: '::after', istege: true }],
    ['ses', 'ikon', '#btn-ses'],
    [
      'dil',
      'nesne',
      '#btn-dil',
      {
        ic: [
          ['yazi', 'yazi'],
          ['zemin', 'kutu', 'span:first-child']
        ]
      }
    ],
    ['tema', 'resim', '#btn-tema .tema-gok'],
    ['buton', 'nesne', '.uyg-btn', DUGME],
    ['zemin', 'cam', '.ust-ic']
  ]
}
export const ALT = {
  ad: 'footer',
  sec: '.alt',
  katmanlar: [
    ['baslik', 'yazi', '.alt-baslik'],
    ['linkler', 'yazi', 'nav a'],
    ['ders', 'yazi', '.alt-not'],
    ['telif', 'yazi', '.alt-son'],
    ['cizgi', 'cizgi', '.alt-son'],
    ['zemin', 'zemin']
  ]
}

// y: bölümün okunduğu kaydırma konumu
const P = (q, o) =>
  `(() => { const e = document.querySelector('${q}'); return e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * ${o} })()`
// Oda menüsünde ilk oda seçili görünsün: Salon'a inip başa döner
const SALON = `(async () => {
  const git = y => scrollTo({ top: y, behavior: 'instant' })
  git(document.querySelector('#salon').getBoundingClientRect().top + scrollY - 200)
  await new Promise(r => setTimeout(r, 900))
  git(0)
  document.querySelector('#serit ul').scrollLeft = 0
})()`
const ORTA = q =>
  `(() => { const b = document.querySelector('${q}').getBoundingClientRect(); return b.top + scrollY + b.height / 2 - innerHeight / 2 })()`
const slayt = (ad, durum, sira, ek) => ({
  y: P('.gun', sira / 5),
  bekle: 1100,
  sabit: true,
  katmanlar: [
    [
      ad,
      'grup',
      '.',
      {
        durum,
        ...ek,
        ic: [
          ['saat', 'yazi', '.gun-saat'],
          ['aciklama', 'yazi', '.gun-yazi'],
          ['saatler', 'yazi', '.gun-serit span, .gun-serit small'],
          ['ikonlar', 'ikon', '.gun-serit button'],
          ['ilerleme', 'kutu', '.gun-serit', { sahte: '::before' }],
          ['golge', 'gecis', '.gun-gorseller', { sahte: '::after' }],
          ['gorsel', 'resim', '.gun-gorseller picture img', { duz: true }]
        ]
      }
    ]
  ]
})

const ANA = {
  ad: 'anasayfa',
  dosya: 'web-anasayfa',
  url: 'index.html',
  sahne: true,
  bolumler: [
    {
      ad: 'header',
      sec: '#sahne',
      y: 0,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['baslik', 'yazi', 'h1.dev'],
        ['buton ac', 'nesne', '#acilis .dugme.acik', { ...DUGME, durum: 'normal' }],
        [
          'buton hover',
          'nesne',
          '#acilis .dugme.acik',
          { sinif: 'd-uzerinde', durum: 'hover', gizli: true, ic: HOVER }
        ],
        [
          'buton gez',
          'nesne',
          '#btn-gez',
          {
            ic: [
              ['yazi', 'yazi'],
              ['ikon', 'ikon'],
              ['zemin', 'cam', '.']
            ]
          }
        ],
        [
          'kaydir',
          'nesne',
          '#ipucu',
          {
            ic: [
              ['yazi', 'yazi'],
              ['ikon', 'kutu', 'i']
            ]
          }
        ],
        ['gorsel', 'resim', 'canvas#ev']
      ]
    },
    {
      ad: 'uygulama',
      sec: '#sahne',
      y: `document.querySelector('#is-tel').offsetTop + innerHeight * .7`,
      bekle: 1600,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['telefon', 'nesne', '#tel', TELEFON],
        ['baslik', 'yazi', '.ts-metin h2'],
        ['liste', 'yazi', '#ts-adim li'],
        ['buton ac', 'nesne', '.ts-metin .dugme:not(.cizgili)', DUGME],
        ['buton indir', 'nesne', '.ts-metin .dugme.cizgili', DUGME],
        ['secili', 'kutu', '#ts-adim li.aktif', { sahte: '::before' }],
        ['cizgi', 'cizgi', '#ts-adim li'],
        ['zemin', 'gecis', '#tel-sahne']
      ]
    },
    {
      ad: 'slider',
      sec: '.gun-sabit',
      boy: 900,
      parcalar: [
        {
          y: P('.gun', 0),
          bekle: 1100,
          sabit: true,
          katmanlar: [
            ['baslik', 'yazi', '#gun-baslik'],
            ['buton', 'nesne', '#gun-uygula', DUGME],
            ['cizgi', 'cizgi', '.gun-serit']
          ]
        },
        slayt('sabah', 'slayt1', 0),
        slayt('misafir', 'slayt2', 2, { gizli: true }),
        slayt('film', 'slayt3', 3, { gizli: true })
      ]
    },
    {
      ad: 'odalar',
      sec: '.dalis-sabit',
      y: P('.dalis', 0.18),
      bekle: 1600,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['baslik', 'yazi', '#dalis-baslik'],
        ['buton', 'nesne', '.dalis-orta .dugme', DUGME],
        [
          'oda',
          'nesne',
          '.d-oda a',
          {
            her: ODA,
            golgesiz: true,
            ic: [
              ['yazi', 'yazi', 'b, small', { istege: true }],
              ['gorsel', 'resim', '.', { haric: 'b, small', duz: true }]
            ]
          }
        ],
        [
          'cihazlar',
          'grup',
          '.',
          {
            ic: [
              [
                'cihaz',
                'resim',
                '.d-cihaz img',
                {
                  tasan: 40,
                  her: `e => (${CIHAZ})(e).replace('isik', 'avize').replace('asistan', 'sesli asistan')`
                }
              ]
            ]
          }
        ],
        // Sitedeki geçiş 410vh boyundadır; ekrana düşen parçası kaydırılmış daire geçişle aynı görünür
        [
          'zemin',
          'gecis',
          '^.dalis',
          {
            ekran: true,
            ayar: {
              olcek: 138.9,
              kay: [0, 30],
              d: [
                { hex: '1C2F4B', op: 100, yer: 0 },
                { hex: '0B1422', op: 100, yer: 100 }
              ]
            }
          }
        ]
      ]
    },
    {
      ad: 'durum',
      sec: '.durum',
      katmanlar: [
        ['baslik', 'yazi', '#durum-baslik'],
        ['aciklama', 'yazi', '#durum-cumle'],
        ['degerler', 'yazi', '#canli dd'],
        ['adlar', 'yazi', '#canli dt'],
        ['cizgi', 'cizgi', '#canli, #canli > div'],
        ['buton', 'nesne', '#durum-dugme .cip', { her: `(e, i) => 'buton ' + ['isik', 'perde', 'kapi'][i]` }],
        ['sema yazi', 'yazi', '.ak-cumle'],
        ['sema', 'resim', '.akis'],
        ['kart', 'kutu', '.durum-akis'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'hakkinda',
      sec: '.kunye-ic',
      katmanlar: [
        ['gorsel', 'resim', '.kunye-kemer img'],
        ['baslik', 'yazi', '#kunye-baslik'],
        ['adlar', 'yazi', '#kunye-liste dt'],
        ['bilgiler', 'yazi', '#kunye-liste dd'],
        ['cizgi', 'cizgi', '#kunye-liste > div'],
        ['link', 'yazi', '#btn-tekrar'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'sorular',
      sec: '.sss',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['sorular', 'yazi', 'summary'],
        [
          'oklar',
          'resim',
          '.sss-liste',
          {
            css: '.yk-sec *{color:transparent!important;border-top-color:transparent!important}.yk-sec details{border-color:transparent!important}'
          }
        ],
        ['cizgi', 'cizgi', 'details'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'kapanis',
      sec: '.kapanis',
      y: ORTA('.kapanis'),
      sabit: true,
      katmanlar: [
        ['baslik', 'yazi', '#kapanis-baslik'],
        ['buton', 'nesne', '.dugme', DUGME],
        ['golge', 'gecis', '.', { sahte: '::after', adlar: ['golge', 'yazi golge'] }],
        ['gorsel', 'resim', '#kapanis-gorsel', { duz: true }]
      ]
    }
  ]
}

const ODALAR = {
  ad: 'odalar',
  dosya: 'web-icsayfa1',
  url: 'odalar.html',
  bolumler: [
    {
      ad: 'header',
      sec: '.o-ust',
      y: 0,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '#o-cumle'],
        [
          'arama',
          'nesne',
          'label.ara',
          {
            ic: [
              ['yazi', 'yazi', 'input'],
              ['ikon', 'ikon'],
              ['zemin', 'kutu']
            ]
          }
        ],
        [
          'tur',
          'nesne',
          'label.o-tur',
          {
            ic: [
              ['yazi', 'yazi', 'select'],
              ['ok', 'ikon', 'select'],
              ['zemin', 'kutu', 'select']
            ]
          }
        ],
        ['plan yazi', 'yazi', '.plan-ipucu'],
        ['plan', 'resim', '.o-plan .plan'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'oda menu',
      sec: '#serit',
      once: SALON,
      bekle: 900,
      katmanlar: [
        ['linkler', 'yazi', 'li a'],
        ['secili', 'kutu', 'ul > i'],
        ['cizgi', 'cizgi', '.'],
        ['zemin', 'zemin']
      ]
    },
    {
      her: 'section.oda',
      ad: ODA,
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['bilgi', 'yazi', '.oda-satir p'],
        ['link', 'yazi', '.oda-satir .cizgi-link'],
        ['buton', 'nesne', '.oda-isik', DUGME],
        ['gorsel', 'resim', '.oda-gorsel a', { duz: false }],
        [
          'cihazlar',
          'grup',
          '.cihazlar',
          {
            ic: [
              [
                'cihaz',
                'nesne',
                'li.cihaz',
                {
                  her: CIHAZ,
                  anahtar: CIHAZ_DOSYA,
                  ic: [
                    ['yazi', 'yazi', 'h3, p'],
                    ['anahtar', 'nesne', '.anahtar', ANAHTAR],
                    ['gorsel', 'resim', 'img'],
                    ['zemin', 'kutu']
                  ]
                }
              ]
            ]
          }
        ],
        ['cizgi', 'cizgi', '.', { istege: true }],
        ['zemin', 'zemin']
      ]
    }
  ]
}

const DEGERLER = [
  ['degerler', 'yazi', '.e-sayilar dd'],
  ['adlar', 'yazi', '.e-sayilar dt'],
  ['cizgi', 'cizgi', '.e-sayilar > div']
]
const ENERJI = {
  ad: 'enerji',
  dosya: 'web-icsayfa2',
  url: 'enerji.html',
  bekle: `document.querySelector('#gk-simdi').hidden`,
  bolumler: [
    {
      ad: 'header',
      sec: '#gokyuzu',
      y: 0,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '#gk-cumle'],
        ['saat', 'yazi', '#gk-saat'],
        ['etiket', 'nesne', '.gk-etiket li', { her: `(e, i) => ['ev', 'gunes', 'pil', 'sebeke'][i]` }],
        ['cetvel', 'resim', '.gk-cetvel', { tasan: 14 }],
        ['akis', 'resim', '.gk-akis'],
        ['golge', 'gecis', '.', { sahte: '::after', istege: true }],
        [
          'gorsel',
          'resim',
          '.',
          { haric: '.gk-etiket, .gk-alt, .gk-akis', duz: true, css: '.gokyuzu::after { content: none !important }' }
        ]
      ]
    },
    {
      ad: 'sahneler',
      sec: '#sahneler',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        [
          'sahne',
          'nesne',
          '#modlar button',
          {
            her: `e => e.dataset.mod`,
            ic: [
              ['yazi', 'yazi'],
              ['ikon', 'ikon'],
              ['zemin', 'kutu']
            ]
          }
        ],
        ['gorsel', 'resim', '#ev-kap'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'gunluk',
      sec: '.e-grafik:has(#gun)',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['aciklama', 'yazi', 'header > p'],
        ['buton', 'nesne', '#hava button', { her: `(e, i) => 'buton ' + ['gunesli', 'bulutlu', 'yagmurlu'][i]` }],
        ...DEGERLER,
        ['grafik', 'resim', '#gun .g-kap'],
        ['renkler', 'resim', '#gun .g-lejant'],
        ['link', 'yazi', '#gun summary'],
        ['kart', 'kutu', '#gun'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'odalar',
      sec: '.e-oda',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['adlar', 'yazi', '.cubuklar span'],
        ['degerler', 'yazi', '.cubuklar b'],
        ['cubuklar', 'kutu', '.cubuklar u'],
        ['cubuk zemin', 'kutu', '.cubuklar i'],
        ['plan', 'resim', '#oda-plan .plan'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'tasarruf',
      sec: '.e-grafik:has(#yil)',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['aciklama', 'yazi', 'header > p:not(.e-not)'],
        ['ayarlar', 'yazi', '.e-ayar span, .e-ayar output'],
        ['surgu panel', 'resim', '#panel'],
        ['surgu pil', 'resim', '#kapasite'],
        ...DEGERLER,
        ['not', 'yazi', '.e-not'],
        ['grafik', 'resim', '#yil .g-kap'],
        ['renkler', 'resim', '#yil .g-lejant'],
        ['link', 'yazi', '#yil summary'],
        ['kart', 'kutu', '#yil'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'otomasyon',
      sec: 'section:has(#kurallar)',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['link', 'yazi', '.e-bas .cizgi-link'],
        ['kurallar', 'yazi', '.kural h3, .kural p'],
        ['ikonlar', 'ikon', '.kural > svg'],
        ['dene', 'yazi', '.kural-dene'],
        [
          'anahtarlar',
          'grup',
          '.',
          {
            ic: [
              [
                'anahtar',
                'nesne',
                '.kural .anahtar',
                { ...ANAHTAR, her: `e => ({ gece: 'gece', gunduz: 'gunduz' })[e.dataset.kural] || e.dataset.kural` }
              ]
            ]
          }
        ],
        ['cizgi', 'cizgi', '.kural'],
        ['zemin', 'zemin']
      ]
    }
  ]
}

const UYGULAMA = {
  ad: 'uygulama',
  dosya: 'web-icsayfa3',
  url: 'uygulama.html',
  bolumler: [
    {
      ad: 'header',
      sec: '.u-sahne',
      y: 0,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['telefon', 'nesne', '#tel', TELEFON],
        KEMER('kemer'),
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '.u-metin > p'],
        ['buton indir', 'nesne', '.u-metin .dugme:not(.cizgili)', DUGME],
        ['buton ac', 'nesne', '.u-metin .dugme.cizgili', DUGME],
        ['kare kod', 'resim', '.u-kare img'],
        ['kod yazi', 'yazi', '.u-kare p'],
        ['zemin', 'zemin', '.', { boy: 900 }]
      ]
    },
    {
      ad: 'ozellikler',
      sec: '#ozellik',
      boy: 3780,
      parcalar: [
        ...[2, 4, 6].map((n, i) => ({
          y: ORTA(`#ozellik > li:nth-child(${n})`),
          bekle: 1300,
          sabit: true,
          katmanlar: [
            ['telefon ' + ['takip', 'enerji', 'kural'][i], 'nesne', '^#tel', TELEFON],
            KEMER('kemer ' + ['takip', 'enerji', 'kural'][i])
          ]
        })),
        {
          // Bütün anlatımlar okunduğu andaki yerinde durur
          once: `document.head.append(Object.assign(document.createElement('style'), { textContent: '#ozellik > li > div { transform: none !important; opacity: 1 !important; transition: none !important }' }))`,
          katmanlar: [
            [
              'ozellik',
              'yazi',
              '#ozellik > li > div',
              {
                her: `(e, i) => ['ev plani', 'takip', 'kamera', 'enerji', 'arama', 'kural'][i]`,
                dolu: true
              }
            ],
            ['ikonlar', 'ikon', '#ozellik > li > div > svg', { dolu: true }],
            ['zemin', 'zemin']
          ]
        }
      ]
    },
    {
      ad: 'kurulum',
      sec: '#kur',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        [
          'sekmeler',
          'nesne',
          '#kur-sekme',
          {
            ic: [
              ['yazi', 'yazi'],
              ['ikonlar', 'ikon'],
              ['secili', 'kutu', '#kur-sekme > i'],
              ['zemin', 'kutu']
            ]
          }
        ],
        [
          'adim',
          'nesne',
          '#kur-adim > li',
          {
            her: `(e, i) => ['adim simge', 'adim yukle', 'adim pencere'][i]`,
            ic: [
              ['yazi', 'yazi', ':scope > p'],
              ['gorsel', 'resim', '.c-pencere'],
              ['zemin', 'kutu']
            ]
          }
        ],
        ['not', 'yazi', '#kur-not'],
        ['zemin', 'zemin']
      ]
    }
  ]
}

export const RENKLER = [
  ['adlar', 'yazi', '#renk span:not(.gizli)'],
  ['renk', 'kutu', '#renk button > i', { her: `e => e.parentElement.querySelector('b').innerText` }]
]
export const YAZILAR = [
  [
    'font',
    'nesne',
    '#font > li',
    {
      her: `(e, i) => ['marcellus', 'cormorant', 'figtree'][i]`,
      ic: [
        ['ornek', 'yazi', ':scope > b'],
        ['yazi', 'yazi', 'div'],
        ['zemin', 'kutu']
      ]
    }
  ],
  ['adlar', 'yazi', '#olcu li > span'],
  ['olculer', 'yazi', '#olcu li small'],
  ['ornekler', 'yazi', '#olcu .t-ornek'],
  ['cizgi', 'cizgi', '#olcu li']
]
const DURUM = (ad, sira) =>
  [
    ['normal', '.dugme:not(.d-uzerinde):not(.d-odak):not(.kapali)'],
    ['hover', '.d-uzerinde', { ic: HOVER }],
    ['odak', '.d-odak', { tasan: 7, ic: [['cizgi', 'kutu', '.', { odak: true }], ...YAZI_ZEMIN] }],
    ['kapali', '.kapali', { anahtar: `() => '${ad} normal'` }]
  ].map(([d, q, ek]) => [`${ad} ${d}`, 'nesne', `#dugmeler ul:nth-of-type(${sira}) ${q}`, ek || {}])
export const BUTONLAR = [
  ...DURUM('birincil', 1),
  ...DURUM('ikincil', 2),
  ['durumlar', 'yazi', '#dugmeler small'],
  ['turler', 'yazi', '#dugmeler h4'],
  ['baslik', 'yazi', '.t-kutu:has(#dugmeler) h3'],
  ['kart', 'kutu', '.t-kutu:has(#dugmeler)']
]
export const KUMANDALAR = [
  ['anahtar', 'nesne', '#kumanda .anahtar', { ...ANAHTAR, her: ANAHTAR.anahtar }],
  ['surgu', 'resim', '#kumanda .surgu-cizgi'],
  [
    'onay kutusu',
    'nesne',
    '#kumanda .kutucuk',
    {
      ic: [
        ['yazi', 'yazi'],
        ['isaret', 'ikon'],
        ['zemin', 'kutu', 'i']
      ]
    }
  ],
  ['secim', 'nesne', '#kumanda .cipler button', { her: `(e, i) => ['secim acik', 'secim kapali'][i]`, ic: YAZI_ZEMIN }],
  ['link', 'yazi', '#kumanda .cizgi-link'],
  ['adlar', 'yazi', '#kumanda .t-satir > span'],
  ['cizgi', 'cizgi', '#kumanda .t-satir'],
  ['baslik', 'yazi', '.t-kutu:has(#kumanda) h3'],
  ['kart', 'kutu', '.t-kutu:has(#kumanda)']
]
const ALAN = {
  her: `e => 'alan ' + e.querySelector('label').innerText.replace(/Adın.*/, 'ad').replace('E-posta', 'eposta')`,
  ic: [
    ['etiket', 'yazi', 'label'],
    ['hata', 'yazi', '.hata', { istege: true }],
    ['yazi', 'yazi', 'input, textarea, select', { istege: true }],
    ['ok', 'ikon', 'select', { istege: true }],
    ['isaret', 'ikon', '.', { istege: true }],
    ['zemin', 'kutu', 'input, textarea, select']
  ]
}
export const FORM = [
  ['alan', 'nesne', '#t-form .alan', ALAN],
  ['baslik', 'yazi', '.t-kutu:has(#t-form) h3'],
  ['kart', 'kutu', '.t-kutu:has(#t-form)']
]
export const IKONLAR = [
  ['ikonlar', 'ikon', '#ikonlar li svg'],
  ['baslik', 'yazi', '.t-kutu:has(#ikonlar) h3'],
  ['kart', 'kutu', '.t-kutu:has(#ikonlar)']
]
// Tasarım sayfasındaki her iş: yazısı ve görselleriyle bir grup
const IS = (ad, no, ic) => [
  ad,
  'grup',
  `.surec-adim:nth-of-type(${no})`,
  { ic: [['yazi', 'yazi', ':scope > div:first-child'], ...ic] }
]
const TASARIM = {
  ad: 'tasarim',
  dosya: 'web-icsayfa4',
  url: 'hakkimizda.html',
  bolumler: [
    {
      ad: 'header',
      sec: '.t-ust',
      y: 0,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '.t-yan p'],
        ['buton', 'nesne', '#izgara-btn', DUGME],
        ['gorsel', 'resim', '#karsilastir'],
        ['zemin', 'zemin']
      ]
    },
    { ad: 'renkler', sec: '#renkler', katmanlar: [['baslik', 'yazi', 'h2'], ...RENKLER, ['zemin', 'zemin']] },
    {
      ad: 'yazilar',
      sec: '#yazilar',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['deneme yazi', 'yazi', '.t-dene > span'],
        ['deneme kutu', 'nesne', '#dene', { ic: YAZI_ZEMIN }],
        ...YAZILAR,
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'bilesenler',
      sec: '#bilesenler',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['butonlar', 'grup', '.', { ic: BUTONLAR }],
        ['kumandalar', 'grup', '.', { ic: KUMANDALAR }],
        ['form', 'grup', '.', { ic: FORM }],
        ['ikonlar', 'grup', '.', { ic: IKONLAR }],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: '3d ev',
      sec: '#model',
      y: ORTA('#asama'),
      bekle: 5200,
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        ['buton', 'nesne', '#asama-sec button', { her: `(e, i) => 'buton ' + ['kafes', 'kil', 'bitmis'][i]` }],
        ['surgu', 'resim', '#asama-surgu'],
        ['gorsel', 'resim', '.asama-sahne'],
        ['adlar', 'yazi', '.asama-liste dt'],
        ['bilgiler', 'yazi', '.asama-liste dd'],
        ['cizgi', 'cizgi', '.asama-liste > div'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: 'photoshop',
      sec: '#dosyalar',
      katmanlar: [
        ['baslik', 'yazi', 'h2'],
        IS('moodboard', 1, [['gorsel', 'resim', '.pafta img']]),
        IS('wireframe', 2, [['gorsel', 'resim', '.pafta img']]),
        IS('web', 3, [
          ['isaretler', 'resim', '.katmanlar', { css: '.katmanlar li { color: transparent !important }' }],
          [
            'secim',
            'nesne',
            '#comp-sec',
            {
              ic: [
                ['yazi', 'yazi'],
                ['secili', 'kutu', '[aria-pressed="true"]'],
                ['cerceve', 'kutu', '[aria-pressed="false"]', { her: `(e, i) => ['hover', 'slider', 'izgara'][i]` }]
              ]
            }
          ],
          ['gorsel', 'resim', '#comp', { duz: true }]
        ]),
        IS('mobil', 4, [
          ['ekran', 'resim', '.ekranlar img', { her: `(e, i) => ['anasayfa', 'menu', 'oda', 'ev ekrani'][i]` }]
        ]),
        IS('dokular', 5, [
          [
            'doku',
            'resim',
            '.dokular > figure',
            { her: `(e, i) => ['lacivert mermer', 'krem mermer', 'traverten', 'siva'][i]` }
          ]
        ]),
        IS('maket', 6, [['maket', 'resim', '.maketler img', { her: `(e, i) => ['laptop', 'telefon'][i]` }]]),
        ['zemin', 'zemin']
      ]
    }
  ]
}

const ILETISIM = {
  ad: 'iletisim',
  dosya: 'web-icsayfa5',
  url: 'iletisim.html',
  bolumler: [
    {
      ad: 'icerik',
      sec: '.i-sahne',
      y: 0,
      boy: 900,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '.i-metin > p'],
        ['bilgiler', 'yazi', '.i-bilgi'],
        [
          'form',
          'grup',
          '.',
          {
            ic: [
              ['alan', 'nesne', '#form .alan', ALAN],
              ['buton', 'nesne', '#form .dugme', DUGME],
              ['sayac', 'yazi', '#sayac'],
              ['not', 'yazi', '.form-not'],
              ['kart', 'kutu', '#form']
            ]
          }
        ],
        ['harita', 'resim', '#harita'],
        ['zemin', 'zemin', '.', { boy: 900 }]
      ]
    }
  ]
}

// Kaynaklar: her bölümde başlık, açıklama ve en çok üç sütunluk liste
const SUTUN = ['sol', 'orta', 'sag'],
  SUTUNLA = `document.querySelectorAll('.kaynak-tur ul').forEach(u => {
    const x = [...new Set([...u.children].map(l => Math.round(l.getBoundingClientRect().left)))].sort((a, b) => a - b)
    for (const l of u.children) {
      const a = l.querySelector('a'), s = document.createElement('span')
      s.append(a.firstChild)
      a.prepend(s)
      l.dataset.sutun = x.indexOf(Math.round(l.getBoundingClientRect().left))
    }
  })`,
  LISTE = (sutun = SUTUN, sinir = '') => [
    ['baslik', 'yazi', 'h2'],
    ['aciklama', 'yazi', 'p'],
    ...sutun.flatMap((a, i) => [
      [sutun[1] ? 'adlar ' + a : 'adlar', 'yazi', `li[data-sutun="${i}"]${sinir} span`, { istege: true }],
      [sutun[1] ? 'lisans ' + a : 'lisans', 'yazi', `li[data-sutun="${i}"]${sinir} small`, { istege: true }]
    ]),
    ['cizgi', 'cizgi', `li${sinir} a`, { istege: true }],
    ['ust cizgi', 'cizgi', '.'],
    ['zemin', 'zemin']
  ]
const KAYNAKLAR = {
  ad: 'kaynaklar',
  dosya: 'web-icsayfa6',
  url: 'kaynaklar.html',
  once: SUTUNLA,
  bolumler: [
    {
      ad: 'header',
      sec: '.sayfa-ust',
      y: 0,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['zemin', 'zemin']
      ]
    },
    {
      ad: `e => ['modeller', 'dokular', 'gokyuzu', 'yazi tipleri', 'kutuphaneler', 'proje'][[...document.querySelectorAll('.kaynak-tur')].indexOf(e)]`,
      her: '.kaynak-tur',
      katmanlar: LISTE()
    }
  ]
}

// 404: karanlık kat, asansör kapısı kapalı
const KAT = [
    'kat',
    'nesne',
    '#katlar a',
    {
      her: `e => 'kat ' + e.querySelector('span').innerText.replace('Ana Sayfa', 'anasayfa')`,
      ic: [
        ['yazi', 'yazi'],
        ['daire', 'resim', 'b', { css: 'html.yk .katlar b.yk-sec { color: transparent !important }' }],
        ['zemin', 'kutu']
      ]
    }
  ],
  ASANSOR = [
    [
      'gosterge',
      'nesne',
      '.as-gosterge',
      {
        ic: [
          ['yazi', 'yazi'],
          ['zemin', 'kutu']
        ]
      }
    ],
    [
      'isik',
      'nesne',
      '.as-anahtar',
      {
        ic: [
          ['yazi', 'yazi'],
          [
            'dugme',
            'resim',
            'i',
            {
              duz: true,
              css: 'html.yk .as-anahtar i.yk-sec { box-shadow: inset 0 -20px 0 #cfc5b1, inset 0 0 0 1px #0003 !important }'
            }
          ]
        ]
      }
    ],
    [
      'kapi',
      'resim',
      '.as-kabin',
      {
        duz: true,
        tasan: 9,
        css: 'html.yk .as-kabin.yk-sec { box-shadow: 0 0 0 6px #8a6234, 0 0 0 9px #3d2a15 !important }'
      }
    ]
  ]
const HATA = {
  ad: 'hata',
  dosya: 'web-icsayfa7',
  url: '404.html',
  bolumler: [
    {
      ad: 'icerik',
      sec: '#yok',
      y: 0,
      boy: 900,
      katmanlar: [
        ['baslik', 'yazi', 'h1'],
        ['aciklama', 'yazi', '.buyuk'],
        KAT,
        ['asansor', 'grup', '.', { ic: ASANSOR }],
        ['zemin', 'zemin', '.', { boy: 900 }]
      ]
    }
  ]
}

// Stil rehberi: Tasarım sayfasındaki renk, yazı ve bileşen bölümleri kendi başlığıyla tek yüzeyde
export const STIL = [
  {
    ad: 'stil rehberi',
    dosya: 'stil_rehberi',
    url: 'hakkimizda.html',
    once: `(async () => {
      const q = s => document.querySelector(s)
      q('.t-ust h1').innerHTML = 'Stil <em>Rehberi</em>'
      q('.t-yan p').textContent = 'Akıllı Ev sitesinin ve uygulamasının renkleri, yazıları ve parçaları. Web 1440 px ve 12 kolon, telefon 390 px ve 4 kolon.'
      for (const s of ['#karsilastir', '#izgara-btn', '.t-dene']) q(s).remove()
      await new Promise(r => setTimeout(r, 600)) // sayfa ölçüleri bir kez daha yazar
      const tel = ['47 / 48', '35 / 36', '22 / 25', '20 / 30', '17 / 28', '15 / 23', '13 / 17']
      // Sayfa ölçüyü ilk <small> etiketine yazar; telefon ölçüsü onun altında ayrı satırdır
      document.querySelectorAll('#olcu li > small').forEach((e, i) => {
        const k = document.createElement('div'), t = document.createElement('small')
        k.style.cssText = 'display:grid;justify-items:start;white-space:nowrap;grid-column:' + getComputedStyle(e).gridColumn
        e.replaceWith(k)
        t.textContent = 'Telefon ' + tel[i] + ' px'
        k.append(e, t)
        for (const x of [e, t]) x.style.cssText = 'grid-column:1;justify-self:start'
      })
      await new Promise(r => setTimeout(r, 300))
    })()`,
    bolumler: [
      {
        ad: 'header',
        sec: '.t-ust',
        y: 0,
        katmanlar: [
          ['baslik', 'yazi', 'h1'],
          ['aciklama', 'yazi', '.t-yan p'],
          ['zemin', 'zemin']
        ]
      },
      ...TASARIM.bolumler
        .slice(1, 4)
        .map(b => ({ ...b, katmanlar: b.katmanlar.filter(k => !k[0].startsWith('deneme')) }))
    ]
  }
]

// Moodboard: panodaki yazılar, renkler, dokular ve görseller dört grup
const RESIM = (sinif, ad) => [ad, 'resim', '.' + sinif]
export const MOODBOARD = [
  {
    ad: 'moodboard',
    dosya: 'moodboard',
    url: 'scripts/photoshop/panolar/moodboard.html',
    gruplar: [
      {
        ad: 'yazilar',
        sec: '.pano',
        katmanlar: [
          ['baslik', 'yazi', 'h1'],
          ['yazi tipi', 'yazi', '.font', { her: `(e, i) => ['marcellus', 'cormorant', 'figtree'][i]` }],
          ['adlar', 'yazi', '.fad span'],
          ['his', 'yazi', '.his'],
          ['fotograf', 'yazi', '.foto']
        ]
      },
      {
        ad: 'renkler',
        sec: '.pano',
        katmanlar: [
          ['adlar', 'yazi', '.renk p'],
          ['renk', 'kutu', '.renk i', { her: `(e, i) => ['lacivert', 'bronz', 'acik bronz', 'tarcin', 'fildisi'][i]` }]
        ]
      },
      {
        ad: 'dokular',
        sec: '.pano',
        katmanlar: [
          RESIM('mermer', 'lacivert mermer'),
          RESIM('traverten', 'traverten'),
          RESIM('ceviz', 'ceviz'),
          RESIM('krem', 'krem mermer')
        ]
      },
      {
        ad: 'gorseller',
        sec: '.pano',
        katmanlar: [
          RESIM('deniz', 'gokdelen'),
          RESIM('salon', 'salon'),
          RESIM('gece', 'aksam'),
          RESIM('mutfak', 'mutfak'),
          RESIM('banyo', 'banyo'),
          RESIM('balkon', 'balkon')
        ]
      },
      { ad: 'zemin', tek: true, sec: '.pano', katmanlar: [['zemin', 'zemin']] }
    ]
  }
]

const asistanli = b => ({ ...b, katmanlar: [ASISTAN, ...b.katmanlar] })
export const WEB = [ANA, ODALAR, ENERJI, UYGULAMA, TASARIM, ILETISIM, KAYNAKLAR, HATA].map(p => ({
  ...p,
  bolumler: [asistanli(p.bolumler[0]), ...p.bolumler.slice(1), ALT]
}))

// --- Telefon ekranları (390 × 844) ---
const LOGO = MENU.katmanlar.find(k => k[0] === 'logo'),
  DIL = MENU.katmanlar.find(k => k[0] === 'dil')
const M_MENU = {
  ad: 'menu',
  sec: '#ust',
  sabit: true,
  katmanlar: [
    LOGO,
    ['buton', 'nesne', '.uyg-btn', DUGME],
    ['menu ikon', 'kutu', '#btn-menu i'],
    ['zemin', 'cam', '.ust-ic']
  ]
}
const M_ACIK = {
  ad: 'acik menu',
  sec: '#ust',
  sabit: true,
  once: `document.querySelector('#btn-menu').click()`,
  bekle: 1700,
  katmanlar: [
    LOGO,
    ['buton', 'nesne', '.uyg-btn', DUGME],
    ['kapat', 'resim', '#btn-menu'],
    ['linkler', 'yazi', 'nav.menu a'],
    ['ses', 'ikon', '#btn-ses'],
    DIL,
    ['tema', 'resim', '#btn-tema .tema-gok'],
    ['zemin', 'cam', 'nav.menu', { duz: true }]
  ]
}
const M_ODA_MENU = {
  ad: 'oda menu',
  sec: '#serit',
  sabit: true,
  once: `document.querySelector('#serit ul').scrollLeft = 0`,
  katmanlar: [
    ['gecis', 'solma', 'ul', { bas: 0.84 }],
    ['linkler', 'yazi', 'li:nth-child(-n+4) a'],
    ['secili', 'kutu', 'ul > i', { istege: true }],
    ['cizgi', 'cizgi', '.'],
    ['zemin', 'zemin']
  ]
}
const M_ANA = {
  ad: 'header',
  sec: '#sahne',
  y: 0,
  sabit: true,
  katmanlar: ANA.bolumler[0].katmanlar.filter(k => k[0] !== 'buton hover')
}
const EKRANLAR = [
  {
    ad: 'anasayfa',
    dosya: 'mobil-ekran1',
    url: 'index.html',
    sahne: true,
    gruplar: [M_MENU, M_ANA, { ...M_ACIK, durum: 'menu', gizli: true, ustte: true }]
  },
  { ad: 'menu', dosya: 'mobil-ekran2', url: 'index.html', sahne: true, gruplar: [M_ACIK] },
  {
    ad: 'uygulama',
    dosya: 'mobil-ekran3',
    url: 'uygulama.html',
    gruplar: [
      M_MENU,
      {
        ad: 'header',
        sec: '.u-sahne',
        y: 0,
        sabit: true,
        katmanlar: [
          ['baslik', 'yazi', 'h1'],
          ['aciklama', 'yazi', '.u-metin > p'],
          ['buton indir', 'nesne', '.u-metin .dugme:not(.cizgili)', DUGME],
          ['buton ac', 'nesne', '.u-metin .dugme.cizgili', DUGME],
          ['telefon', 'resim', '.u-ilk', { duz: true }],
          ['zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'odalar',
    dosya: 'mobil-ekran4',
    url: 'odalar.html',
    gruplar: [
      M_MENU,
      { ...ODALAR.bolumler[0], sabit: true },
      { ...M_ODA_MENU, once: SALON, bekle: 900 },
      {
        ad: 'salon',
        sec: '#salon',
        sabit: true,
        katmanlar: [
          ['gorsel', 'resim', '.oda-gorsel a'],
          ['zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'oda',
    dosya: 'mobil-ekran5',
    url: 'odalar.html',
    gruplar: [
      { ...M_MENU, y: `document.querySelector('#salon').getBoundingClientRect().top + scrollY - 60`, bekle: 900 },
      M_ODA_MENU,
      {
        ad: 'salon',
        sec: '#salon',
        sabit: true,
        katmanlar: [
          ['baslik', 'yazi', 'h2'],
          ['bilgi', 'yazi', '.oda-satir p'],
          ['link', 'yazi', '.oda-satir .cizgi-link'],
          ['buton', 'nesne', '.oda-isik', DUGME],
          [
            'cihaz',
            'nesne',
            'li.cihaz:nth-child(-n+3)',
            {
              her: CIHAZ,
              anahtar: CIHAZ_DOSYA,
              ic: [
                ['yazi', 'yazi', 'h3, p'],
                ['anahtar', 'nesne', '.anahtar', ANAHTAR],
                ['gorsel', 'resim', 'img'],
                ['zemin', 'kutu']
              ]
            }
          ],
          ['gorsel', 'resim', '.oda-gorsel a'],
          ['zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'enerji',
    dosya: 'mobil-ekran6',
    url: 'enerji.html',
    bekle: ENERJI.bekle,
    gruplar: [M_MENU, ENERJI.bolumler[0]]
  },
  {
    ad: 'iletisim',
    dosya: 'mobil-ekran7',
    url: 'iletisim.html',
    gruplar: [
      M_MENU,
      {
        ad: 'icerik',
        sec: '.i-sahne',
        y: 0,
        sabit: true,
        katmanlar: [
          ['baslik', 'yazi', 'h1'],
          ['aciklama', 'yazi', '.i-metin > p'],
          ['bilgiler', 'yazi', '.i-bilgi'],
          ['harita', 'resim', '#harita', { duz: true }],
          ['zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'ev ekrani',
    dosya: 'mobil-ekran8',
    url: 'app.html',
    gruplar: [
      {
        ad: 'header',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['tarih', 'yazi', '.e-bas > p'],
          ['ikonlar', 'ikon', '.e-dugme'],
          ['ikon zemin', 'kutu', '.e-dugme button'],
          ['baslik', 'yazi', '.ev-cumle'],
          ['aciklama', 'yazi', '.ev-alt'],
          [
            'mod',
            'nesne',
            '.parcali',
            {
              ic: [
                ['yazi', 'yazi'],
                ['secili', 'kutu', 'button[aria-pressed=true], button[aria-selected=true]'],
                ['zemin', 'kutu']
              ]
            }
          ]
        ]
      },
      {
        ad: 'plan',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['plan', 'resim', '.ev-plan .plan'],
          ['aciklama', 'yazi', '.plan-ipucu']
        ]
      },
      {
        ad: 'bilgiler',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['kart', 'nesne', '.ikikart .kutu', { her: `(e, i) => ['kart calisiyor', 'kart guc'][i]`, ic: YAZI_ZEMIN }]
        ]
      },
      {
        ad: 'sahneler',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['baslik', 'yazi', '.baslik-satir h3'],
          ['link', 'yazi', '.baslik-satir button'],
          ['ok', 'ikon', '.baslik-satir button'],
          ['sahne', 'nesne', '.sahne-d', { her: `e => e.dataset.mod` }]
        ]
      },
      {
        ad: 'menu',
        sec: '.sekmeler',
        sabit: true,
        katmanlar: [
          ['yazi', 'yazi'],
          ['ikonlar', 'ikon'],
          ['secili', 'kutu', '.s-iz'],
          ['zemin', 'cam']
        ]
      },
      { ad: 'zemin', tek: true, sec: '.ekr-ev', sabit: true, katmanlar: [['zemin', 'zemin', '.', { boy: 844 }]] }
    ]
  },
  {
    ad: 'tasarim',
    dosya: 'mobil-ekran9',
    url: 'hakkimizda.html',
    gruplar: [
      M_MENU,
      { ...TASARIM.bolumler[0], sabit: true },
      {
        ad: 'renkler',
        sec: '#renkler',
        sabit: true,
        katmanlar: [
          ['baslik', 'yazi', 'h2'],
          ['zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'kaynaklar',
    dosya: 'mobil-ekran10',
    url: 'kaynaklar.html',
    once: SUTUNLA,
    gruplar: [
      M_MENU,
      { ...KAYNAKLAR.bolumler[0], sabit: true },
      { ad: 'modeller', sec: '.kaynak-tur', sabit: true, katmanlar: LISTE(['tek'], ':nth-child(-n+9)') }
    ]
  },
  {
    ad: 'hata',
    dosya: 'mobil-ekran11',
    url: '404.html',
    gruplar: [
      M_MENU,
      {
        ad: 'icerik',
        sec: '#yok',
        y: 0,
        sabit: true,
        katmanlar: [
          ['asansor', 'grup', '.', { ic: ASANSOR }],
          ['baslik', 'yazi', 'h1'],
          ['aciklama', 'yazi', '.buyuk'],
          [KAT[0], KAT[1], '#katlar a:nth-child(-n+4)', KAT[3]],
          ['zemin', 'zemin']
        ]
      }
    ]
  }
]
// Asistan düğmesi üst menüsü olan ekranlarda, ilk bölümün üstünde durur
export const MOBIL = EKRANLAR.map(p => {
  const i = p.gruplar.findIndex(g => g.sec !== '#ust')
  return p.gruplar[0].sec === '#ust' && i > 0
    ? { ...p, gruplar: p.gruplar.map((g, k) => (k === i ? asistanli(g) : g)) }
    : p
})
