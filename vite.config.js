import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
const kok = import.meta.dirname
const sayfalar = ['index', 'odalar', 'uygulama', 'enerji', 'hakkimizda', 'iletisim', 'kaynaklar']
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
export default defineConfig({
  base: './', // dist klasörü herhangi bir alt adreste çalışır
  plugins: [parcalar()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: Object.fromEntries(sayfalar.map(s => [s, resolve(kok, s + '.html')])) } }
})
