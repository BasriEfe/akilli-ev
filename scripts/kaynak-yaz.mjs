// kaynak.txt ve kaynaklar.html dosyalarını tek listeden üretir. Kullanılan modeller public/models klasöründen okunur.
import { readdirSync, writeFileSync, readFileSync } from 'node:fs'
const PH = a => [a.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), `https://polyhaven.com/a/${a}`, 'CC0']
const pk = JSON.parse(readFileSync('package.json')),
  surum = a => JSON.parse(readFileSync(`node_modules/${a}/package.json`)).version
const doku = [...new Set(readdirSync('public/textures').map(f => f.replace(/_(diff|nor|rough)\.webp$/, '')))]
const G = [
  [
    ['3D modeller', '3D models'],
    [
      'Poly Haven, hepsi CC0. Boyutları küçültüldü, dokuları WebP yapıldı, geometrileri Draco ile sıkıştırıldı.',
      'Poly Haven, all CC0. Resized, textures converted to WebP, geometry compressed with Draco.'
    ],
    readdirSync('public/models').map(f => PH(f.replace('.glb', '')))
  ],
  [
    ['Dokular', 'Textures'],
    [
      'Poly Haven, CC0. Mermer, traverten ve sıva dokuları ise bu proje için Photoshop’ta yapıldı.',
      'Poly Haven, CC0. The marble, travertine and plaster were made in Photoshop for this project.'
    ],
    doku.map(PH)
  ],
  [
    ['Gökyüzü ve ışık', 'Sky and light'],
    ['HDRI haritaları, Poly Haven, CC0.', 'HDRI maps, Poly Haven, CC0.'],
    ['kloofendal_48d_partly_cloudy_puresky', 'kloppenheim_06_puresky'].map(PH)
  ],
  [
    ['Yazı tipleri', 'Typefaces'],
    [
      'Google Fonts, SIL Open Font License. Dosyalar Fontsource paketlerinden gelir.',
      'Google Fonts, SIL Open Font License. Files come from the Fontsource packages.'
    ],
    [
      ['Marcellus', 'https://fonts.google.com/specimen/Marcellus', 'OFL 1.1'],
      ['Cormorant Garamond', 'https://fonts.google.com/specimen/Cormorant+Garamond', 'OFL 1.1'],
      ['Figtree', 'https://fonts.google.com/specimen/Figtree', 'OFL 1.1']
    ]
  ],
  [
    ['Kütüphaneler', 'Libraries'],
    ['Sitenin çalışırken ve geliştirilirken kullandığı paketler.', 'Packages used at runtime and during development.'],
    [
      [`Three.js ${surum('three')}`, 'https://threejs.org', 'MIT'],
      [`GSAP ${surum('gsap')}`, 'https://gsap.com', 'GSAP Standard'],
      [`Lenis ${surum('lenis')}`, 'https://lenis.darkroom.engineering', 'MIT'],
      ['Draco (çözücü)', 'https://github.com/google/draco', 'Apache 2.0'],
      [`Vite ${surum('vite')}`, 'https://vite.dev', 'MIT'],
      ['glTF Transform', 'https://gltf-transform.dev', 'MIT'],
      ['Playwright', 'https://playwright.dev', 'Apache 2.0'],
      ['sharp', 'https://sharp.pixelplumbing.com', 'Apache 2.0'],
      ['Fontsource', 'https://fontsource.org', 'MIT']
    ]
  ],
  [
    ['Bu proje için yapılanlar', 'Made for this project'],
    [
      'İkonlar, logo, kurşun kalem eskiz, gökdelen, daire ve cihazların çoğu elde yazıldı ya da çizildi. Stok fotoğraf ve hazır ikon paketi yok. Oda ve cihaz görselleri kendi 3D sahnemizden alındı.',
      'The icons, logo, pencil sketch, tower, flat and most devices were coded or drawn by hand. No stock photos or icon packs. Room and device images are renders of our own 3D scene.'
    ],
    []
  ]
]
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
let t = `AKILLI EV\nKullanılan dış kaynaklar (isim, bağlantı, lisans)\n${'='.repeat(52)}\n`
for (const [a, n, l] of G) {
  t += `\n${a[0].toLocaleUpperCase('tr')}\n${n[0]}\n`
  for (const x of l) t += `- ${x[0]} | ${x[1]} | ${x[2]}\n`
}
t +=
  '\nLİSANSLAR\n- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/\n- SIL OFL 1.1: https://openfontlicense.org\n- MIT: https://opensource.org/license/mit\n- Apache 2.0: https://www.apache.org/licenses/LICENSE-2.0\n- GSAP Standard License: https://gsap.com/standard-license\n'
writeFileSync('kaynak.txt', t)
writeFileSync(
  'kaynaklar.html',
  `<!doctype html>
<html lang="tr">
<head>
<!-- @kafa -->
<title data-en="Sources and Licences | Smart Home">Kaynaklar ve Lisanslar | Akıllı Ev</title>
<meta name="description" content="Sitede kullanılan 3D modeller, dokular, gökyüzü haritaları, yazı tipleri ve kütüphaneler; bağlantıları ve lisanslarıyla." data-en-content="3D models, textures, sky maps, typefaces and libraries used on the site, with links and licences.">
<meta property="og:image" content="/img/kule-gun.webp">
<script type="module" src="/src/pages/kaynaklar.js"></script>
</head>
<body class="kaynaklar-sayfa">
<!-- @ust -->
<main id="icerik">
  <section class="sayfa-ust"><div class="sar"><h1 data-b><span data-en="Sources">Kaynaklar</span></h1></div></section>
  <div class="sar">
${G.map(([a, n, l]) => `    <section class="kaynak-tur"><div><h2 style="font-size:clamp(1.7rem,1.2rem + 1.8vw,2.8rem)" data-en="${esc(a[1])}">${a[0]}</h2><p data-en="${esc(n[1])}">${n[0]}</p></div>${l.length ? `<ul>${l.map(x => `<li><a href="${x[1]}" target="_blank" rel="noopener">${x[0]}<small>${x[2]}</small></a></li>`).join('')}</ul>` : ''}</section>`).join('\n')}
  </div>
</main>
<!-- @alt -->
</body>
</html>
`
)
