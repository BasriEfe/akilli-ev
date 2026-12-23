// Photoshop dosyalarındaki bütün katmanlar burada yazılıdır.
// Her satır bir katman: [adı, türü, sayfadaki yeri, ek ayar]. Listede üstte olan, Katmanlar panelinde de üsttedir.
// Adlar düz ve kısa: Baslik, Aciklama, Buton, Gorsel, Golge, Zemin. Zemin her zaman en altta.

const YAZI_IKON = [
  ['Yazi', 'yazi'],
  ['Ikon', 'ikon'],
  ['Zemin', 'kutu']
]
const ANAHTAR = {
  anahtar: `e => 'Anahtar ' + (e.matches('[aria-checked=true],[aria-pressed=true]') ? 'Acik' : 'Kapali')`,
  ic: [
    ['Dugme', 'kutu', 'i', { sahte: '::after' }],
    ['Zemin', 'kutu', 'i']
  ]
}
const YAZI_ZEMIN = [
  ['Yazi', 'yazi'],
  ['Zemin', 'kutu']
]
// Hover: düğmenin üstüne gelince dolan bronz renk
const HOVER = [
  ['Yazi', 'yazi'],
  ['Ikon', 'ikon', '.', { istege: true }],
  ['Zemin', 'kutu', '.', { renkten: '::before' }]
]
const TELEFON = {
  ic: [
    ['Kamera', 'kutu', '.tel-ada'],
    ['Ekran', 'resim', '.tel-ekran'],
    ['Cerceve', 'resim', '.', { haric: '.tel-ekran, .tel-ada' }]
  ]
}
// Telefonun ekran görüntüsü ayrı bir dosyadır; Smart Object açılınca ekran değiştirilebilir

export const MENU = {
  ad: 'Menu',
  sec: '#ust',
  y: 0,
  sabit: true,
  katmanlar: [
    [
      'Logo',
      'nesne',
      'a.marka',
      {
        ic: [
          ['Yazi', 'yazi'],
          ['Cati', 'ikon', '.s-a, .s-b, .s-b path'],
          ['Kemer', 'ikon', '.s-c'],
          ['Kapi', 'ikon', '.s-d']
        ]
      }
    ],
    ['Linkler', 'yazi', 'nav.menu a'],
    ['Secili Cizgi', 'kutu', 'nav.menu a[aria-current]', { sahte: '::after' }],
    ['Ses', 'ikon', '#btn-ses'],
    [
      'Dil',
      'nesne',
      '#btn-dil',
      {
        ic: [
          ['Yazi', 'yazi'],
          ['Zemin', 'kutu', 'span:first-child']
        ]
      }
    ],
    ['Gece Gunduz', 'resim', '#btn-tema .tema-gok'],
    ['Buton Uygulamayi Ac', 'nesne', '.uyg-btn'],
    [
      'Asistan',
      'nesne',
      '^#btn-asistan',
      {
        istege: true,
        ic: [
          ['Ikon', 'ikon'],
          ['Zemin', 'kutu']
        ]
      }
    ],
    ['Zemin', 'cam', '.ust-ic']
  ]
}
export const ALT = {
  ad: 'Alt Bilgi',
  sec: '.alt',
  katmanlar: [
    ['Baslik', 'yazi', '.alt-baslik'],
    ['Linkler', 'yazi', 'nav a'],
    ['Ders Notu', 'yazi', '.alt-not'],
    ['Telif', 'yazi', '.alt-son'],
    ['Cizgi', 'cizgi', '.alt-son'],
    ['Zemin', 'zemin']
  ]
}

// y: bölümün okunduğu kaydırma konumu
const P = (q, o) =>
  `(() => { const e = document.querySelector('${q}'); return e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * ${o} })()`
const ORTA = q =>
  `(() => { const b = document.querySelector('${q}').getBoundingClientRect(); return b.top + scrollY + b.height / 2 - innerHeight / 2 })()`
const slayt = (no, sira, ek) => ({
  y: P('.gun', sira / 5),
  bekle: 1100,
  sabit: true,
  katmanlar: [
    [
      'Slayt ' + no,
      'grup',
      '.',
      {
        durum: 'slayt' + no,
        ...ek,
        ic: [
          ['Saat', 'yazi', '.gun-saat'],
          ['Aciklama', 'yazi', '.gun-yazi'],
          ['Ilerleme', 'kutu', '.gun-serit', { sahte: '::before' }],
          ['Golge', 'gecis', '.gun-gorseller', { sahte: '::after' }],
          ['Gorsel', 'resim', '.gun-gorseller picture img', { duz: true }]
        ]
      }
    ]
  ]
})

const ANA = {
  ad: 'Ana Sayfa',
  dosya: 'web-anasayfa',
  url: 'index.html',
  sahne: true,
  bolumler: [
    {
      ad: 'Giris',
      sec: '#sahne',
      y: 0,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['Baslik', 'yazi', 'h1.dev'],
        ['Buton Uygulamayi Ac', 'nesne', '#acilis .dugme.acik', { durum: 'normal' }],
        [
          'Buton Uygulamayi Ac Hover',
          'nesne',
          '#acilis .dugme.acik',
          { sinif: 'd-uzerinde', durum: 'hover', gizli: true, ic: HOVER }
        ],
        [
          'Buton Evi 3D Gez',
          'nesne',
          '#btn-gez',
          {
            ic: [
              ['Yazi', 'yazi'],
              ['Ikon', 'ikon'],
              ['Zemin', 'cam', '.']
            ]
          }
        ],
        [
          'Asagi Kaydir',
          'nesne',
          '#ipucu',
          {
            ic: [
              ['Yazi', 'yazi'],
              ['Ikon', 'kutu', 'i']
            ]
          }
        ],
        ['Gorsel', 'resim', 'canvas#ev']
      ]
    },
    {
      ad: 'Uygulama',
      sec: '#sahne',
      y: `document.querySelector('#is-tel').offsetTop + innerHeight * .7`,
      bekle: 1600,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['Telefon', 'nesne', '#tel', TELEFON],
        ['Baslik', 'yazi', '.ts-metin h2'],
        ['Liste', 'yazi', '#ts-adim li'],
        ['Buton Uygulamayi Ac', 'nesne', '.ts-metin .dugme:not(.cizgili)'],
        ['Buton Uygulamayi Indir', 'nesne', '.ts-metin .dugme.cizgili'],
        ['Secili Cizgi', 'kutu', '#ts-adim li.aktif', { sahte: '::before' }],
        ['Cizgiler', 'cizgi', '#ts-adim li'],
        ['Zemin', 'gecis', '#tel-sahne']
      ]
    },
    {
      ad: 'Bir Gun',
      sec: '.gun-sabit',
      boy: 900,
      parcalar: [
        {
          y: P('.gun', 0),
          bekle: 1100,
          sabit: true,
          katmanlar: [
            ['Baslik', 'yazi', '#gun-baslik'],
            ['Buton Bu Sahneyi Uygula', 'nesne', '#gun-uygula'],
            ['Saatler', 'yazi', '.gun-serit span, .gun-serit small'],
            ['Ikonlar', 'ikon', '.gun-serit', { tekrenk: true }],
            ['Cizgi', 'cizgi', '.gun-serit']
          ]
        },
        slayt(3, 3, { gizli: true }),
        slayt(2, 2, { gizli: true }),
        slayt(1, 0)
      ]
    },
    {
      ad: 'Odalar',
      sec: '.dalis-sabit',
      y: P('.dalis', 0.18),
      bekle: 1600,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['Baslik', 'yazi', '#dalis-baslik'],
        ['Buton Butun Odalari Gor', 'nesne', '.dalis-orta .dugme'],
        [
          'Oda',
          'nesne',
          '.d-oda a',
          {
            her: `e => e.querySelector('b')?.innerText || 'Balkon'`,
            ic: [
              ['Yazi', 'yazi', 'b, small', { istege: true }],
              ['Gorsel', 'resim', '.', { haric: 'b, small', duz: true }]
            ]
          }
        ],
        [
          'Cihaz',
          'resim',
          '.d-cihaz img',
          {
            tasan: 40,
            her: `e => ({ kahve: 'Kahve Makinesi', robot: 'Robot Supurge', 'isik-salon': 'Avize', asistan: 'Sesli Asistan', masalamba: 'Masa Lambasi', temizleyici: 'Hava Temizleyici', camasir: 'Camasir Makinesi' })[e.src.split('/').pop().split('.')[0]]`
          }
        ],
        ['Zemin', 'gecis', '^.dalis', { ekran: true }]
      ]
    },
    {
      ad: 'Durum',
      sec: '.durum',
      katmanlar: [
        ['Baslik', 'yazi', '#durum-baslik'],
        ['Aciklama', 'yazi', '#durum-cumle'],
        ['Degerler', 'yazi', '#canli dd'],
        ['Deger Adlari', 'yazi', '#canli dt'],
        ['Cizgiler', 'cizgi', '#canli, #canli > div'],
        ['Buton', 'nesne', '#durum-dugme .cip', { her: `e => 'Buton ' + e.innerText` }],
        ['Sema Yazisi', 'yazi', '.ak-cumle'],
        ['Enerji Semasi', 'resim', '.akis'],
        ['Kart', 'kutu', '.durum-akis'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Ev Hakkinda',
      sec: '.kunye-ic',
      katmanlar: [
        ['Gorsel', 'resim', '.kunye-kemer img'],
        ['Baslik', 'yazi', '#kunye-baslik'],
        ['Bilgi Adlari', 'yazi', '#kunye-liste dt'],
        ['Bilgiler', 'yazi', '#kunye-liste dd'],
        ['Cizgiler', 'cizgi', '#kunye-liste > div'],
        ['Link Girisi Izle', 'yazi', '#btn-tekrar'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Sorular',
      sec: '.sss',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Sorular', 'yazi', 'summary'],
        [
          'Oklar',
          'resim',
          '.sss-liste',
          {
            css: '.yk-sec *{color:transparent!important;border-top-color:transparent!important}.yk-sec details{border-color:transparent!important}'
          }
        ],
        ['Cizgiler', 'cizgi', 'details'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Kapanis',
      sec: '.kapanis',
      y: ORTA('.kapanis'),
      sabit: true,
      katmanlar: [
        ['Baslik', 'yazi', '#kapanis-baslik'],
        ['Buton Uygulamayi Ac', 'nesne', '.dugme'],
        ['Golge', 'gecis', '.', { sahte: '::after' }],
        ['Gorsel', 'resim', '#kapanis-gorsel', { duz: true }]
      ]
    }
  ]
}

const ODALAR = {
  ad: 'Odalar',
  dosya: 'web-icsayfa1',
  url: 'odalar.html',
  bolumler: [
    {
      ad: 'Giris',
      sec: '.o-ust',
      y: 0,
      katmanlar: [
        ['Baslik', 'yazi', 'h1'],
        ['Aciklama', 'yazi', '#o-cumle'],
        [
          'Arama Kutusu',
          'nesne',
          'label.ara',
          {
            ic: [
              ['Yazi', 'yazi', 'input'],
              ['Ikon', 'ikon'],
              ['Zemin', 'kutu']
            ]
          }
        ],
        [
          'Tur Secimi',
          'nesne',
          'label.o-tur',
          {
            ic: [
              ['Yazi', 'yazi', 'select'],
              [
                'Zemin',
                'resim',
                'select',
                {
                  css: '.yk-sec{-webkit-text-fill-color:transparent!important}.yk-sec::placeholder{color:transparent!important}'
                }
              ]
            ]
          }
        ],
        ['Plan Yazisi', 'yazi', '.plan-ipucu'],
        ['Ev Plani', 'resim', '.o-plan .plan'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Oda Menusu',
      sec: '#serit',
      katmanlar: [
        ['Odalar', 'yazi', 'li a'],
        ['Secili Cizgi', 'kutu', 'ul > i'],
        ['Cizgiler', 'cizgi', '.'],
        ['Zemin', 'zemin']
      ]
    },
    {
      her: 'section.oda',
      ad: `e => e.querySelector('h2').innerText`,
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Bilgi', 'yazi', '.oda-satir p'],
        ['Link 3D Gez', 'yazi', '.oda-satir .cizgi-link'],
        ['Buton Isik', 'nesne', '.oda-isik'],
        ['Gorsel', 'resim', '.oda-gorsel a', { duz: false }],
        [
          'Cihazlar',
          'grup',
          '.cihazlar',
          {
            ic: [
              [
                'Cihaz',
                'nesne',
                'li.cihaz',
                {
                  her: `e => e.querySelector('h3').innerText`,
                  ic: [
                    ['Yazi', 'yazi', 'h3, p'],
                    ['Anahtar', 'nesne', '.anahtar', ANAHTAR],
                    ['Gorsel', 'resim', 'img'],
                    ['Zemin', 'kutu']
                  ]
                }
              ]
            ]
          }
        ],
        ['Cizgi', 'cizgi', '.', { istege: true }],
        ['Zemin', 'zemin']
      ]
    }
  ]
}

const DEGERLER = [
  ['Degerler', 'yazi', '.e-sayilar dd'],
  ['Deger Adlari', 'yazi', '.e-sayilar dt'],
  ['Cizgiler', 'cizgi', '.e-sayilar > div']
]
const ENERJI = {
  ad: 'Enerji',
  dosya: 'web-icsayfa2',
  url: 'enerji.html',
  bolumler: [
    {
      ad: 'Giris',
      sec: '#gokyuzu',
      y: 0,
      sabit: true,
      boy: 900,
      katmanlar: [
        ['Baslik', 'yazi', 'h1'],
        ['Aciklama', 'yazi', '#gk-cumle'],
        ['Saat', 'yazi', '#gk-saat'],
        ['Buton Simdiye Don', 'nesne', '#gk-simdi', { ic: YAZI_ZEMIN }],
        ['Etiket', 'nesne', '.gk-etiket li', { her: `(e, i) => 'Etiket ' + ['Ev', 'Gunes', 'Pil', 'Sebeke'][i]` }],
        ['Saat Cetveli', 'resim', '.gk-cetvel', { tasan: 14 }],
        ['Enerji Hatti', 'resim', '.gk-akis'],
        ['Golge', 'gecis', '.', { sahte: '::after', istege: true }],
        ['Gorsel', 'resim', '.', { haric: '.gk-etiket, .gk-alt, .gk-akis', duz: true }]
      ]
    },
    {
      ad: 'Sahneler',
      sec: '#sahneler',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        [
          'Sahne',
          'nesne',
          '#modlar button',
          {
            her: `e => e.querySelector('b').innerText`,
            ic: [
              ['Yazi', 'yazi'],
              ['Ikon', 'ikon'],
              ['Zemin', 'kutu']
            ]
          }
        ],
        ['Gorsel', 'resim', '#ev-kap'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Gunluk Tuketim',
      sec: '.e-grafik:has(#gun)',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Aciklama', 'yazi', 'header > p'],
        ['Buton', 'nesne', '#hava button', { her: `e => 'Buton ' + e.innerText` }],
        ...DEGERLER,
        ['Grafik', 'resim', '#gun .g-kap'],
        ['Renk Aciklamasi', 'resim', '#gun .g-lejant'],
        ['Link Tablo', 'yazi', '#gun summary'],
        ['Kart', 'kutu', '#gun'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Odalara Gore',
      sec: '.e-oda',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Oda Adlari', 'yazi', '.cubuklar span'],
        ['Degerler', 'yazi', '.cubuklar b'],
        ['Cubuklar', 'kutu', '.cubuklar u'],
        ['Cubuk Zemini', 'kutu', '.cubuklar i'],
        ['Ev Plani', 'resim', '#oda-plan .plan'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Yillik Tasarruf',
      sec: '.e-grafik:has(#yil)',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Aciklama', 'yazi', 'header > p:not(.e-not)'],
        ['Ayarlar', 'yazi', '.e-ayar span, .e-ayar output'],
        ['Surgu Panel', 'resim', '#panel'],
        ['Surgu Pil', 'resim', '#kapasite'],
        ...DEGERLER,
        ['Not', 'yazi', '.e-not'],
        ['Grafik', 'resim', '#yil .g-kap'],
        ['Renk Aciklamasi', 'resim', '#yil .g-lejant'],
        ['Link Tablo', 'yazi', '#yil summary'],
        ['Kart', 'kutu', '#yil'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Otomasyonlar',
      sec: 'section:has(#kurallar)',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Link Kural Yaz', 'yazi', '.e-bas .cizgi-link'],
        ['Kurallar', 'yazi', '.kural h3, .kural p'],
        ['Ikonlar', 'ikon', '.kural > svg'],
        ['Simdi Dene', 'yazi', '.kural-dene'],
        [
          'Anahtarlar',
          'grup',
          '.',
          { ic: [['Anahtar', 'nesne', '.kural .anahtar', { ...ANAHTAR, her: `(e, i) => 'Anahtar ' + (i + 1)` }]] }
        ],
        ['Cizgiler', 'cizgi', '.kural'],
        ['Zemin', 'zemin']
      ]
    }
  ]
}

const UYGULAMA = {
  ad: 'Uygulama',
  dosya: 'web-icsayfa3',
  url: 'uygulama.html',
  bolumler: [
    {
      ad: 'Giris',
      sec: '.u-sahne',
      y: 0,
      boy: 900,
      katmanlar: [
        ['Telefon', 'nesne', '#tel', TELEFON],
        ['Baslik', 'yazi', 'h1'],
        ['Aciklama', 'yazi', '.u-metin > p'],
        ['Buton Uygulamayi Indir', 'nesne', '.u-metin .dugme:not(.cizgili)'],
        ['Buton Tarayicida Ac', 'nesne', '.u-metin .dugme.cizgili'],
        ['Kare Kod', 'resim', '.u-kare img'],
        ['Kod Yazisi', 'yazi', '.u-kare p'],
        ['Zemin', 'zemin', '.', { boy: 900 }]
      ]
    },
    {
      ad: 'Ozellikler',
      sec: '#ozellik',
      boy: 3780,
      parcalar: [
        ...[2, 4, 6].map((n, i) => ({
          y: ORTA(`#ozellik > li:nth-child(${n})`),
          bekle: 1300,
          sabit: true,
          katmanlar: [[`Telefon ${i + 1}`, 'nesne', '^#tel', TELEFON]]
        })),
        {
          katmanlar: [
            ['Ozellik', 'yazi', '#ozellik > li > div', { her: `e => e.querySelector('h3').innerText`, dolu: true }],
            ['Ikonlar', 'ikon', '#ozellik > li > div > svg', { dolu: true }],
            ['Zemin', 'zemin']
          ]
        }
      ]
    },
    {
      ad: 'Kurulum',
      sec: '#kur',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        [
          'Sekmeler',
          'nesne',
          '#kur-sekme',
          {
            ic: [
              ['Yazi', 'yazi'],
              ['Secili Ikon', 'ikon', 'button[aria-selected=true]'],
              ['Ikonlar', 'ikon', 'button:not([aria-selected=true])'],
              ['Secili Zemin', 'kutu', '#kur-sekme > i'],
              ['Zemin', 'kutu']
            ]
          }
        ],
        [
          'Adim',
          'nesne',
          '#kur-adim > li',
          {
            her: `(e, i) => 'Adim ' + (i + 1)`,
            ic: [
              ['Yazi', 'yazi', ':scope > p'],
              ['Gorsel', 'resim', '.c-pencere'],
              ['Zemin', 'kutu']
            ]
          }
        ],
        ['Not', 'yazi', '#kur-not'],
        ['Zemin', 'zemin']
      ]
    }
  ]
}

export const RENKLER = [
  ['Renk Adlari', 'yazi', '#renk span:not(.gizli)'],
  ['Renk', 'kutu', '#renk button > i', { her: `e => e.parentElement.querySelector('b').innerText` }]
]
export const YAZILAR = [
  [
    'Font',
    'nesne',
    '#font > li',
    {
      her: `e => e.querySelector('span').innerText`,
      ic: [
        ['Ornek', 'yazi', ':scope > b'],
        ['Yazi', 'yazi', 'div'],
        ['Zemin', 'kutu']
      ]
    }
  ],
  ['Olcu Adlari', 'yazi', '#olcu li > span'],
  ['Olculer', 'yazi', '#olcu li > small'],
  ['Ornekler', 'yazi', '#olcu .t-ornek'],
  ['Cizgiler', 'cizgi', '#olcu li']
]
const DURUM = (ad, sira) =>
  [
    ['Normal', '.dugme:not(.d-uzerinde):not(.d-odak):not(.kapali)'],
    ['Hover', '.d-uzerinde', { ic: HOVER }],
    ['Odak', '.d-odak', { tasan: 7, ic: [['Odak Cizgisi', 'kutu', '.', { odak: true }], ...YAZI_ZEMIN] }],
    ['Kapali', '.kapali']
  ].map(([d, q, ek]) => [`${ad} ${d}`, 'nesne', `#dugmeler ul:nth-of-type(${sira}) ${q}`, ek || {}])
export const BUTONLAR = [
  ...DURUM('Birincil', 1),
  ...DURUM('Ikincil', 2),
  ['Durum Adlari', 'yazi', '#dugmeler small'],
  ['Tur Adlari', 'yazi', '#dugmeler h4'],
  ['Baslik', 'yazi', '.t-kutu:has(#dugmeler) h3'],
  ['Kart', 'kutu', '.t-kutu:has(#dugmeler)']
]
export const KUMANDALAR = [
  ['Anahtar', 'nesne', '#kumanda .anahtar', { ...ANAHTAR, her: ANAHTAR.anahtar }],
  ['Surgu', 'resim', '#kumanda .surgu-cizgi'],
  [
    'Onay Kutusu',
    'nesne',
    '#kumanda .kutucuk',
    {
      ic: [
        ['Yazi', 'yazi'],
        ['Isaret', 'ikon'],
        ['Zemin', 'kutu', 'i']
      ]
    }
  ],
  ['Secim', 'nesne', '#kumanda .cipler button', { her: `e => 'Secim ' + e.innerText`, ic: YAZI_ZEMIN }],
  ['Baglanti', 'yazi', '#kumanda .cizgi-link'],
  ['Adlar', 'yazi', '#kumanda .t-satir > span'],
  ['Cizgiler', 'cizgi', '#kumanda .t-satir'],
  ['Baslik', 'yazi', '.t-kutu:has(#kumanda) h3'],
  ['Kart', 'kutu', '.t-kutu:has(#kumanda)']
]
const ALAN = {
  her: `e => 'Alan ' + e.querySelector('label').innerText`,
  ic: [
    ['Etiket', 'yazi', 'label'],
    ['Hata', 'yazi', '.hata', { istege: true }],
    ['Yazi', 'yazi', 'input, textarea, select', { istege: true }],
    [
      'Zemin',
      'resim',
      'input, textarea, select',
      {
        css: '.yk-sec{-webkit-text-fill-color:transparent!important}.yk-sec::placeholder{color:transparent!important}',
        duz: true
      }
    ]
  ]
}
export const FORM = [
  ['Alan', 'nesne', '#t-form .alan', ALAN],
  ['Baslik', 'yazi', '.t-kutu:has(#t-form) h3'],
  ['Kart', 'kutu', '.t-kutu:has(#t-form)']
]
export const IKONLAR = [
  ['Ikonlar', 'ikon', '#ikonlar li svg', { tekrenk: true }],
  ['Baslik', 'yazi', '.t-kutu:has(#ikonlar) h3'],
  ['Kart', 'kutu', '.t-kutu:has(#ikonlar)']
]
const TASARIM = {
  ad: 'Tasarim',
  dosya: 'web-icsayfa4',
  url: 'hakkimizda.html',
  bolumler: [
    {
      ad: 'Giris',
      sec: '.t-ust',
      y: 0,
      katmanlar: [
        ['Baslik', 'yazi', 'h1'],
        ['Aciklama', 'yazi', '.t-yan p'],
        ['Buton Izgarayi Goster', 'nesne', '#izgara-btn'],
        ['Gorsel', 'resim', '#karsilastir'],
        ['Zemin', 'zemin']
      ]
    },
    { ad: 'Renkler', sec: '#renkler', katmanlar: [['Baslik', 'yazi', 'h2'], ...RENKLER, ['Zemin', 'zemin']] },
    {
      ad: 'Yazilar',
      sec: '#yazilar',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Deneme Yazisi', 'yazi', '.t-dene > span'],
        ['Deneme Kutusu', 'nesne', '#dene', { ic: YAZI_ZEMIN }],
        ...YAZILAR,
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Bilesenler',
      sec: '#bilesenler',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Butonlar', 'grup', '.', { ic: BUTONLAR }],
        ['Kumandalar', 'grup', '.', { ic: KUMANDALAR }],
        ['Form', 'grup', '.', { ic: FORM }],
        ['Ikonlar', 'grup', '.', { ic: IKONLAR }],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: '3D Ev',
      sec: '#model',
      y: ORTA('#asama'),
      bekle: 5200,
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Buton', 'nesne', '#asama-sec button', { her: `e => 'Buton ' + e.innerText` }],
        ['Surgu', 'resim', '#asama-surgu'],
        ['Gorsel', 'resim', '.asama-sahne'],
        ['Bilgi Adlari', 'yazi', '.asama-liste dt'],
        ['Bilgiler', 'yazi', '.asama-liste dd'],
        ['Cizgiler', 'cizgi', '.asama-liste > div'],
        ['Zemin', 'zemin']
      ]
    },
    {
      ad: 'Photoshop',
      sec: '#dosyalar',
      katmanlar: [
        ['Baslik', 'yazi', 'h2'],
        ['Dosya', 'yazi', '.surec-adim > div:first-child', { her: `e => e.querySelector('h3').innerText` }],
        ['Gorsel', 'resim', '.surec-adim > :nth-child(2)', { her: `(e, i) => 'Gorsel ' + (i + 1)`, duz: true }],
        ['Zemin', 'zemin']
      ]
    }
  ]
}

const ILETISIM = {
  ad: 'Iletisim',
  dosya: 'web-icsayfa5',
  url: 'iletisim.html',
  bolumler: [
    {
      ad: 'Form',
      sec: '.i-sahne',
      y: 0,
      boy: 900,
      katmanlar: [
        ['Baslik', 'yazi', 'h1'],
        ['Aciklama', 'yazi', '.i-metin > p'],
        ['Bilgiler', 'yazi', '.i-bilgi'],
        ['Alan', 'nesne', '#form .alan', ALAN],
        ['Buton Mesaji Gonder', 'nesne', '#form .dugme'],
        ['Sayac', 'yazi', '#sayac'],
        ['Not', 'yazi', '.form-not'],
        ['Kart', 'kutu', '#form'],
        ['Harita', 'resim', '#harita'],
        ['Zemin', 'zemin']
      ]
    }
  ]
}

export const WEB = [ANA, ODALAR, ENERJI, UYGULAMA, TASARIM, ILETISIM].map(p => ({
  ...p,
  bolumler: [...p.bolumler, ALT]
}))

// --- Telefon ekranları (390 × 844) ---
const LOGO = MENU.katmanlar.find(k => k[0] === 'Logo'),
  DIL = MENU.katmanlar.find(k => k[0] === 'Dil')
const M_MENU = {
  ad: 'Menu',
  sec: '#ust',
  sabit: true,
  katmanlar: [
    LOGO,
    ['Buton Uygulamayi Ac', 'nesne', '.uyg-btn'],
    ['Menu Dugmesi', 'kutu', '#btn-menu i'],
    [
      'Asistan',
      'nesne',
      '^#btn-asistan',
      {
        istege: true,
        ic: [
          ['Ikon', 'ikon'],
          ['Zemin', 'kutu']
        ]
      }
    ],
    ['Zemin', 'cam', '.ust-ic']
  ]
}
const M_ACIK = {
  ad: 'Acik Menu',
  sec: '#ust',
  sabit: true,
  once: `document.querySelector('#btn-menu').click()`,
  bekle: 1700,
  katmanlar: [
    LOGO,
    ['Buton Uygulamayi Ac', 'nesne', '.uyg-btn'],
    ['Kapat Dugmesi', 'resim', '#btn-menu'],
    ['Linkler', 'yazi', 'nav.menu a'],
    ['Ses', 'ikon', '#btn-ses'],
    DIL,
    ['Gece Gunduz', 'resim', '#btn-tema .tema-gok'],
    ['Zemin', 'cam', 'nav.menu', { duz: true }]
  ]
}
const M_ODA_MENU = {
  ad: 'Oda Menusu',
  sec: '#serit',
  sabit: true,
  once: `document.querySelector('#serit ul').scrollLeft = 0`,
  katmanlar: [
    ['Odalar', 'yazi', 'li:nth-child(-n+4) a'],
    ['Secili Cizgi', 'kutu', 'ul > i', { istege: true }],
    ['Cizgiler', 'cizgi', '.'],
    ['Zemin', 'zemin']
  ]
}
const M_ANA = {
  ad: 'Giris',
  sec: '#sahne',
  y: 0,
  sabit: true,
  katmanlar: ANA.bolumler[0].katmanlar.filter(k => !k[0].endsWith('Hover'))
}
export const MOBIL = [
  {
    ad: 'Ana Sayfa',
    dosya: 'mobil-ekran1',
    url: 'index.html',
    sahne: true,
    gruplar: [M_MENU, M_ANA, { ...M_ACIK, durum: 'menu', gizli: true }]
  },
  { ad: 'Menu', dosya: 'mobil-ekran2', url: 'index.html', sahne: true, gruplar: [M_ACIK] },
  {
    ad: 'Uygulama',
    dosya: 'mobil-ekran3',
    url: 'uygulama.html',
    gruplar: [
      M_MENU,
      {
        ad: 'Giris',
        sec: '.u-sahne',
        y: 0,
        sabit: true,
        katmanlar: [
          ['Baslik', 'yazi', 'h1'],
          ['Aciklama', 'yazi', '.u-metin > p'],
          ['Buton Uygulamayi Indir', 'nesne', '.u-metin .dugme:not(.cizgili)'],
          ['Buton Tarayicida Ac', 'nesne', '.u-metin .dugme.cizgili'],
          ['Telefon', 'resim', '.u-ilk', { duz: true }],
          ['Zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'Odalar',
    dosya: 'mobil-ekran4',
    url: 'odalar.html',
    gruplar: [
      M_MENU,
      { ...ODALAR.bolumler[0], sabit: true },
      M_ODA_MENU,
      {
        ad: 'Salon',
        sec: '#salon',
        sabit: true,
        katmanlar: [
          ['Gorsel', 'resim', '.oda-gorsel a'],
          ['Zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'Oda Detay',
    dosya: 'mobil-ekran5',
    url: 'odalar.html',
    gruplar: [
      { ...M_MENU, y: `document.querySelector('#salon').getBoundingClientRect().top + scrollY - 60`, bekle: 900 },
      M_ODA_MENU,
      {
        ad: 'Salon',
        sec: '#salon',
        sabit: true,
        katmanlar: [
          ['Baslik', 'yazi', 'h2'],
          ['Bilgi', 'yazi', '.oda-satir p'],
          ['Link 3D Gez', 'yazi', '.oda-satir .cizgi-link'],
          ['Buton Isik', 'nesne', '.oda-isik'],
          [
            'Cihaz',
            'nesne',
            'li.cihaz:nth-child(-n+2)',
            {
              her: `e => e.querySelector('h3').innerText`,
              ic: [
                ['Yazi', 'yazi', 'h3, p'],
                ['Anahtar', 'nesne', '.anahtar', ANAHTAR],
                ['Gorsel', 'resim', 'img'],
                ['Zemin', 'kutu']
              ]
            }
          ],
          ['Gorsel', 'resim', '.oda-gorsel a'],
          ['Zemin', 'zemin']
        ]
      }
    ]
  },
  { ad: 'Enerji', dosya: 'mobil-ekran6', url: 'enerji.html', gruplar: [M_MENU, ENERJI.bolumler[0]] },
  {
    ad: 'Iletisim',
    dosya: 'mobil-ekran7',
    url: 'iletisim.html',
    gruplar: [
      M_MENU,
      {
        ad: 'Bilgi',
        sec: '.i-sahne',
        y: 0,
        sabit: true,
        katmanlar: [
          ['Baslik', 'yazi', 'h1'],
          ['Aciklama', 'yazi', '.i-metin > p'],
          ['Bilgiler', 'yazi', '.i-bilgi'],
          ['Harita', 'resim', '#harita', { duz: true }],
          ['Zemin', 'zemin']
        ]
      }
    ]
  },
  {
    ad: 'Ev Uygulamasi',
    dosya: 'mobil-ekran8',
    url: 'app.html',
    gruplar: [
      {
        ad: 'Sekmeler',
        sec: '.sekmeler',
        sabit: true,
        katmanlar: [
          ['Yazi', 'yazi'],
          ['Ikonlar', 'ikon', '.', { tekrenk: true }],
          ['Secili Zemin', 'kutu', '.s-iz'],
          ['Zemin', 'cam']
        ]
      },
      {
        ad: 'Sahneler',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['Baslik', 'yazi', '.baslik-satir h3'],
          ['Link Tumu', 'yazi', '.baslik-satir button'],
          ['Sahne', 'nesne', '.sahne-d', { her: `e => e.querySelector('b').innerText` }]
        ]
      },
      {
        ad: 'Bilgiler',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['Kart', 'nesne', '.ikikart .kutu', { her: `e => e.querySelector('small').innerText`, ic: YAZI_ZEMIN }]
        ]
      },
      {
        ad: 'Ev Plani',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['Plan Yazisi', 'yazi', '.plan-ipucu'],
          ['Plan', 'resim', '.ev-plan .plan']
        ]
      },
      {
        ad: 'Ust',
        sec: '.ekr-ev',
        sabit: true,
        katmanlar: [
          ['Tarih', 'yazi', '.e-bas > p'],
          ['Baslik', 'yazi', '.ev-cumle'],
          ['Aciklama', 'yazi', '.ev-alt'],
          [
            'Mod Secimi',
            'nesne',
            '.parcali',
            {
              ic: [
                ['Yazi', 'yazi'],
                ['Secili Zemin', 'kutu', 'button[aria-pressed=true], button[aria-selected=true]'],
                ['Zemin', 'kutu']
              ]
            }
          ],
          ['Ikonlar', 'ikon', '.e-dugme'],
          ['Ikon Zeminleri', 'kutu', '.e-dugme button'],
          ['Zemin', 'zemin', '.', { boy: 844 }]
        ]
      }
    ]
  }
]
