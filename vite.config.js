import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const kok = import.meta.dirname
const sayfalar = ['index', 'odalar', 'uygulama', 'app', 'enerji', 'hakkimizda', 'iletisim', 'kaynaklar']
// Ortak HTML parçaları: <!-- @ust --> gibi işaretler src/parca içindeki dosyayla değişir.
// Böylece üst menü ve alt bilgi tek yerde yazılır ama her sayfada gerçek HTML olarak bulunur.
const parcalar = () => ({
  name: 'html-parcalari',
  transformIndexHtml: { order: 'pre', handler(html, { path }) {
    const ad = path.replace(/^\//, '') || 'index.html'
    for (let i = 0; i < 2; i++) html = html.replace(/<!-- @(\w+) -->/g, (_, p) => readFileSync(resolve(kok, `src/parca/${p}.html`), 'utf8'))
    return html.replaceAll(`data-yol="${ad}"`, `data-yol="${ad}" aria-current="page"`)
  } },
  handleHotUpdate({ file, server }) { if (file.includes('src/parca')) server.ws.send({ type: 'full-reload' }) }
})
// Çevrimdışı çalışma: uygulamanın derlenen dosyaları ve görselleri servis çalışanının listesine yazılır
const cevrimdisi = () => ({
  name: 'cevrimdisi', apply: 'build',
  generateBundle(_, b) {
    const l = new Set(), gez = ad => { const c = b[ad]; if (!c || l.has('./' + ad)) return; l.add('./' + ad); c.viteMetadata?.importedCss.forEach(x => l.add('./' + x)); c.imports?.forEach(gez); c.dynamicImports?.forEach(gez) }
    for (const c of Object.values(b)) if (c.type === 'chunk' && c.isEntry && c.name === 'app') gez(c.fileName)
    for (const a in b) if (/(marcellus|figtree|cormorant(-garamond)?)-latin.*\.woff2$/.test(a)) l.add('./' + a)
    const img = readdirSync(resolve(kok, 'public/img')).filter(f => /^(oda|kule|uygulama)-/.test(f)).map(f => './img/' + f), ch = readdirSync(resolve(kok, 'public/img/cihaz')).map(f => './img/cihaz/' + f)
    const liste = ['./app.html', './uygulama.webmanifest', './favicon.svg', './favicon.png', ...l, ...img, ...ch], h = createHash('sha1').update(liste.join()); for (const f of [...img, ...ch]) h.update(readFileSync(resolve(kok, 'public', f))); h.update(readFileSync(resolve(kok, 'app.html')))
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync(resolve(kok, 'src/sw.js'), 'utf8').replace('__SURUM__', h.digest('hex').slice(0, 10)).replace('__LISTE__', JSON.stringify(liste)) })
  }
})
export default defineConfig({
  base: './', // dist klasörü herhangi bir alt adreste çalışır
  plugins: [parcalar(), cevrimdisi()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: Object.fromEntries(sayfalar.map(s => [s, resolve(kok, s + '.html')])) } }
})
