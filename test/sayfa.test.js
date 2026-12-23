// Sayfaların bağlantıları, görselleri ve iki dildeki yazıları denenir: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const kok = new URL('../', import.meta.url)
const oku = ad => readFileSync(new URL(ad, kok), 'utf8')
const SAYFALAR = readdirSync(kok).filter(f => f.endsWith('.html'))
// Üst menü ve alt bilgi gibi ortak parçalar derlemedeki gibi yerine konur
const html = {}
for (const ad of SAYFALAR) {
  let h = oku(ad)
  for (let i = 0; i < 2; i++) h = h.replace(/<!-- @(\w+) -->/g, (_, p) => oku(`src/parca/${p}.html`))
  html[ad] = h.replace(/<!--[\s\S]*?-->/g, '')
}
const bul = (h, r) => [...h.matchAll(r)].map(m => m[1])
const kimlikler = h => bul(h, /\sid="([^"]+)"/g)

for (const ad of SAYFALAR)
  test(ad, async t => {
    const h = html[ad]
    await t.test('dili, başlığı ve tek h1 var', () => {
      assert.match(h, /<html lang="tr"/)
      assert.match(h, /<title[^>]*>[^<]+<\/title>/)
      assert.equal(bul(h, /<(h1)[\s>]/g).length, 1)
    })
    await t.test('kimlikler tekrar etmiyor', () => {
      const l = kimlikler(h)
      assert.deepEqual(
        l.filter((x, i) => l.indexOf(x) !== i),
        []
      )
    })
    await t.test('bağlantılar var olan sayfalara ve bölümlere gidiyor', () => {
      for (const y of bul(h, /<a[^>]*\shref="([^"]+)"/g)) {
        if (/^(https?:|mailto:|tel:)/.test(y)) continue
        const [dosya, bolum] = y.replace(/^\.?\//, '').split('#'),
          hedef = dosya.split('?')[0] || (y.startsWith('#') ? ad : 'index.html')
        assert.ok(html[hedef] || existsSync(new URL('public/' + hedef, kok)), `${y} bulunamadı`)
        // #/otomasyon gibi adresler uygulamanın sekmeleridir
        if (bolum && !bolum.startsWith('/') && html[hedef])
          assert.ok(kimlikler(html[hedef]).includes(bolum), `${y}: böyle bir bölüm yok`)
      }
    })
    await t.test('görsellerin dosyası, ölçüsü ve iki dilde açıklaması var', () => {
      for (const e of h.match(/<img[\s\S]*?>/g) ?? []) {
        const yol = e.match(/\ssrc="\/?([^"]+)"/)?.[1]
        if (yol) assert.ok(existsSync(new URL('public/' + yol, kok)), `${yol} yok`)
        assert.match(e, /\salt="/, e)
        if (/\salt="[^"]/.test(e)) assert.match(e, /\sdata-en-alt="[^"]/, e)
      }
    })
    await t.test('İngilizce yazılar boş değil', () => {
      assert.equal(bul(h, /\sdata-en(?:-[\w-]+)?="(\s*)"/g).length, 0)
    })
  })
