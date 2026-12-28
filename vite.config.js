import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const kok = import.meta.dirname
const sayfalar = ['index', 'odalar', 'uygulama', 'app', 'enerji', 'hakkimizda', 'iletisim', 'kaynaklar', '404']
// Ortak HTML parçaları: <!-- @ust --> gibi işaretler src/parca içindeki dosyayla değişir.
// Böylece üst menü ve alt bilgi tek yerde yazılır ama her sayfada gerçek HTML olarak bulunur.
const parcalar = () => ({
  name: 'html-parcalari',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const ad = path.replace(/^\//, '') || 'index.html'
      for (let i = 0; i < 2; i++)
        html = html.replace(/<!-- @(\w+) -->/g, (_, p) => readFileSync(resolve(kok, `src/parca/${p}.html`), 'utf8'))
      return html.replaceAll(`data-yol="${ad}"`, `data-yol="${ad}" aria-current="page"`)
    }
  },
  handleHotUpdate({ file, server }) {
    if (file.includes('src/parca')) server.ws.send({ type: 'full-reload' })
  }
})
// Model çözücü public/draco içinde duruyor. Three.js'in kendi kopyası derlemeye ikinci kez girmesin diye adresi boşaltılır
const cozucuTek = () => ({
  name: 'cozucu-tek',
  apply: 'build',
  enforce: 'pre',
  transform(kod, yol) {
    if (yol.includes('loaders/DRACOLoader.js'))
      return kod.replace(/new URL\( '\.\.\/libs\/draco[^)]+\)\.toString\(\)/g, "''")
  }
})
// Çevrimdışı çalışma: uygulamanın derlenen dosyaları ve görselleri servis çalışanının listesine yazılır
const cevrimdisi = () => ({
  name: 'cevrimdisi',
  apply: 'build',
  generateBundle: {
    order: 'post', // Vite yalnızca stil taşıyan boş betikleri sildikten sonra: liste gerçekten var olan dosyalardan oluşur
    handler(_, b) {
      const l = new Set(),
        gez = ad => {
          const c = b[ad]
          if (!c || l.has('./' + ad)) return
          l.add('./' + ad)
          c.viteMetadata?.importedCss.forEach(x => l.add('./' + x))
          c.imports?.forEach(gez)
          c.dynamicImports?.forEach(gez)
        }
      for (const c of Object.values(b)) if (c.type === 'chunk' && c.isEntry && c.name === 'app') gez(c.fileName)
      for (const a in b) if (/(marcellus|figtree|cormorant(-garamond)?)-latin.*\.woff2$/.test(a)) l.add('./' + a)
      const img = readdirSync(resolve(kok, 'public/img'))
          .filter(f => /^(oda|kule|uygulama)-/.test(f))
          .map(f => './img/' + f),
        ch = readdirSync(resolve(kok, 'public/img/cihaz')).map(f => './img/cihaz/' + f)
      const acilis = ['./app.html', './uygulama.webmanifest', './favicon.svg', './favicon.png', ...l],
        gorsel = [...img, ...ch],
        h = createHash('sha1').update([...acilis, ...gorsel].join())
      for (const f of gorsel) h.update(readFileSync(resolve(kok, 'public', f)))
      h.update(readFileSync(resolve(kok, 'app.html')))
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: readFileSync(resolve(kok, 'src/sw.js'), 'utf8')
          .replace('__SURUM__', h.digest('hex').slice(0, 10))
          .replace('__ACILIS__', JSON.stringify(acilis))
          .replace('__GORSEL__', JSON.stringify(gorsel))
      })
    }
  }
})
// Arama motorları ve paylaşım: başlık ile açıklama sayfadan okunur, canonical, Open Graph, JSON-LD ve site haritası üretilir
const ADRES = 'https://basriefe.github.io/akilli-ev/',
  adresi = ad => ADRES + (ad === 'index' ? '' : ad + '.html')
export const arama = () => ({
  name: 'arama',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const ad = path.replace(/^\//, '').replace(/\.html$/, '') || 'index',
        al = r => (html.match(r)?.[1] ?? '').replaceAll('"', '&quot;')
      const baslik = al(/<title[^>]*>([^<]+)/),
        aciklama = al(/name="description"\s+content="([^"]+)/),
        url = adresi(ad),
        gorsel = `${ADRES}img/og/${ad}.jpg`,
        paylasim = `<meta property="og:type" content="website">
<meta property="og:site_name" content="Akıllı Ev">
<meta property="og:locale" content="tr_TR">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:title" content="${baslik}">
<meta property="og:description" content="${aciklama}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${gorsel}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`,
        yerine = etiketler => html.replace(/<meta property="og:image"[^>]*>/, etiketler)
      // 404 sayfası aramada çıkmaz, canonical ve JSON-LD almaz. Her adreste açılabilir, dosyalarını sitenin kökünden ister
      if (ad === '404')
        return process.env.NODE_ENV === 'production'
          ? yerine(paylasim).replace('<head>', `<head>\n<base href="${new URL(ADRES).pathname}">`)
          : yerine(paylasim)
      const ev = {
        '@type': 'WebSite',
        '@id': ADRES + '#site',
        url: ADRES,
        name: 'Akıllı Ev',
        alternateName: 'Smart Home',
        inLanguage: ['tr', 'en'],
        description: '27. kattaki bir evin 3D gezilebilen tanıtım sitesi ve telefona kurulan akıllı ev uygulaması.'
      }
      const sayfa = {
        '@type':
          ad === 'iletisim'
            ? 'ContactPage'
            : ad === 'hakkimizda'
              ? 'AboutPage'
              : ad === 'odalar'
                ? 'CollectionPage'
                : 'WebPage',
        '@id': url,
        url,
        name: baslik,
        description: aciklama,
        isPartOf: { '@id': ADRES + '#site' },
        inLanguage: ['tr', 'en'],
        primaryImageOfPage: gorsel
      }
      const grafik = [ev, sayfa]
      if (ad !== 'index')
        grafik.push({
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: ADRES },
            { '@type': 'ListItem', position: 2, name: baslik.split(' | ')[0], item: url }
          ]
        })
      if (['index', 'uygulama', 'app'].includes(ad))
        grafik.push({
          '@type': 'WebApplication',
          '@id': ADRES + 'app.html#uygulama',
          name: 'Akıllı Ev',
          url: ADRES + 'app.html',
          applicationCategory: 'LifestyleApplication',
          operatingSystem: 'iOS, Android, Windows, macOS',
          browserRequirements: 'JavaScript',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
          featureList: [
            'Oda ve cihaz kontrolü',
            'Güvenlik ve kameralar',
            'Enerji takibi',
            'Sahneler ve otomasyonlar',
            'Çevrimdışı çalışma'
          ]
        })
      // Sayfadaki sık sorulan sorular arama motorlarına da soru-cevap olarak verilir
      const sorular = [
        ...html.matchAll(/<details name="sss">\s*<summary[^>]*>([^<]+)<\/summary>\s*<p[^>]*>([^<]+)<\/p>/g)
      ].map(([, soru, cevap]) => [soru, cevap].map(y => y.trim().replace(/\s+/g, ' ')))
      if (sorular.length)
        grafik.push({
          '@type': 'FAQPage',
          '@id': url + '#sorular',
          mainEntity: sorular.map(([soru, cevap]) => ({
            '@type': 'Question',
            name: soru,
            acceptedAnswer: { '@type': 'Answer', text: cevap }
          }))
        })
      return yerine(`<link rel="canonical" href="${url}">
${paylasim}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': grafik })}</script>`)
    }
  },
  generateBundle() {
    const s = sayfalar
      .filter(a => a !== '404')
      .map(
        a =>
          `  <url><loc>${adresi(a)}</loc><priority>${a === 'index' ? '1.0' : ['uygulama', 'odalar'].includes(a) ? '0.9' : a === 'kaynaklar' ? '0.3' : '0.7'}</priority></url>`
      )
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${s.join('\n')}\n</urlset>\n`
    })
  }
})
// Önce stil dosyaları ve ilk ekranın yazı tipi istenir, betikler onlardan sonra gelir: sayfa daha erken boyanır
const oncelik = () => ({
  name: 'oncelik',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const stiller = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/g) || [],
        yazi = Object.keys(bundle).filter(a => /marcellus-latin(-ext)?-400-normal.*\.woff2$/.test(a))
      for (const s of stiller) html = html.replace(s, '')
      const once = [
        ...yazi.map(a => `  <link rel="preload" as="font" type="font/woff2" crossorigin href="./${a}">\n`),
        ...stiller
      ].join('')
      return html.replace(/[ \t]*<script type="module"/, m => once + m)
    }
  }
})
export default defineConfig({
  base: './', // dist klasörü herhangi bir alt adreste çalışır
  plugins: [cozucuTek(), parcalar(), arama(), oncelik(), cevrimdisi()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: Object.fromEntries(sayfalar.map(s => [s, resolve(kok, s + '.html')])) }
  }
})
