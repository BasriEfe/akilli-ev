// Derlenmiş site gerçek Chrome'da denenir: önce npm run build, sonra npm run test:tarayici
import { after, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { ac } from '../scripts/cek.mjs'

const SAYFALAR = ['index', 'uygulama', 'odalar', 'enerji', 'hakkimizda', 'iletisim', 'kaynaklar', 'app', '404']
const TUR = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  wasm: 'application/wasm'
}
const dosya = yol => readFile(new URL('../dist/' + yol, import.meta.url))
// GitHub Pages gibi davranır: site /akilli-ev/ altındadır, olmayan adrese 404 sayfası döner.
// "inmez" ile seçilen dosyalar sunucuda hata varmış gibi gelmez
async function sun(inmez = () => false) {
  const sunucu = createServer(async (istek, cevap) => {
    const yol = new URL(istek.url, 'http://site').pathname.replace('/akilli-ev/', '') || 'index.html'
    if (inmez(yol, istek.headers.referer ?? '')) return cevap.writeHead(503).end()
    try {
      const veri = await dosya(yol)
      cevap.writeHead(200, { 'content-type': TUR[yol.split('.').pop()] ?? 'application/octet-stream' }).end(veri)
    } catch {
      cevap.writeHead(404, { 'content-type': 'text/html' }).end(await dosya('404.html'))
    }
  })
  await new Promise(r => sunucu.listen(0, r))
  after(() => (sunucu.closeAllConnections(), sunucu.close()))
  return `http://localhost:${sunucu.address().port}/akilli-ev/`
}
const SITE = await sun()
// Yeni bir Chrome'da sayfayı açar, iş bitince kapatır
async function sayfada(adres, { w = 390, h = 844, dil = 'tr', hareket = 'reduce', once, sure = 20 } = {}, is) {
  const { t, b, s } = await ac({ w, h, reducedMotion: hareket })
  try {
    await b.addInitScript(d => localStorage.setItem('ozd-dil', d), dil)
    await once?.(s)
    const cevap = await s.goto(adres.startsWith('http') ? adres : SITE + adres, { waitUntil: 'commit' })
    await s.waitForSelector('html.hazir', { timeout: sure * 1000, state: 'attached' })
    return await is(s, b, cevap)
  } finally {
    await t.close()
  }
}
const odak = s =>
  s.evaluate(() => {
    const e = document.activeElement
    return e === document.body ? 'boş' : e.id || e.getAttribute('href') || e.tagName
  })

// İki rengin karşıtlık oranı (WCAG). Normal yazıda en az 4,5 gerekir
const karsitlik = (...renkler) => {
  const [koyu, acik] = renkler
    .map(renk => {
      const [r, g, b] = renk
        .match(/[\d.]+/g)
        .map(v => (v / 255 <= 0.03928 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    })
    .sort((a, b) => a - b)
  return (acik + 0.05) / (koyu + 0.05)
}

// Yazının arkasındaki gerçek piksellerle en düşük karşıtlık: yazı gizlenir, zemin ekran görüntüsünden okunur
async function zemindeKarsitlik(s, secici) {
  const yazilar = await s.evaluate(
    q =>
      [...document.querySelectorAll(q)].map(e => {
        const { x, y, width, height } = e.getBoundingClientRect(),
          c = getComputedStyle(e)
        return { ad: e.textContent, kutu: { x, y, width, height }, renk: c.color.match(/[\d.]+/g), opaklik: +c.opacity }
      }),
    secici
  )
  await s.addStyleTag({ content: `:is(${secici}) { color: transparent !important; transition: none !important }` })
  const sonuc = {}
  for (const { ad, kutu, renk, opaklik } of yazilar) {
    const nokta = await sharp(await s.screenshot({ clip: kutu }))
      .removeAlpha()
      .raw()
      .toBuffer()
    let enaz = 21
    for (let i = 0; i < nokta.length; i += 3) {
      const zemin = [...nokta.subarray(i, i + 3)],
        yazi = zemin.map((z, j) => renk[j] * opaklik + z * (1 - opaklik))
      enaz = Math.min(enaz, karsitlik(`${yazi}`, `${zemin}`))
    }
    sonuc[ad] = +enaz.toFixed(2)
  }
  return sonuc
}

describe('tarayıcıda', { concurrency: 5 }, () => {
  it('telefon menüsü klavyeyle açılır, odak menüde kalır, Esc düğmeye döner', () =>
    sayfada('iletisim.html', {}, async s => {
      await s.focus('#btn-menu')
      await s.keyboard.press('Enter')
      assert.equal(await s.getAttribute('#btn-menu', 'aria-expanded'), 'true')
      assert.equal(await s.getAttribute('#btn-menu', 'aria-label'), 'Menüyü kapat')
      for (const tus of ['Tab', 'Shift+Tab'])
        for (let i = 0; i < 14; i++) {
          const disarida = await s.evaluate(() => {
            const e = document.activeElement
            return e !== document.body && !e.closest('#ust') && (e.id || e.textContent)
          })
          assert.equal(disarida, false, `${tus} ${i}: odak menünün arkasındaki "${disarida}" üstünde`)
          await s.keyboard.press(tus)
        }
      await s.keyboard.press('Escape')
      assert.equal(await odak(s), 'btn-menu')
      assert.equal(await s.getAttribute('#btn-menu', 'aria-label'), 'Menüyü aç')
      assert.equal(await s.evaluate(() => document.querySelectorAll('[inert]').length), 0)
    }))

  it('bir görsel hiç gelmezse sayfa yine açılır', () =>
    sayfada('hakkimizda.html', { once: s => s.route('**/web-eskiz*', () => {}) }, async s => {
      assert.ok(await s.locator('h1').isVisible())
    }))

  it('3D dosyaları hiç gelmezse ana sayfa kulenin sabit görseliyle açılır', () =>
    sayfada('index.html', { once: s => s.route('**/hdri/*', () => {}), sure: 40 }, async s => {
      assert.ok(await s.locator('#yedek').isVisible())
      assert.ok(await s.getByRole('button', { name: 'Tekrar dene' }).isVisible())
    }))

  it('ilk ziyarette akşam yazıları giriş çizimi sürerken de bitince de okunuyor', () =>
    sayfada('index.html', { w: 1440, h: 900, hareket: 'no-preference', sure: 40 }, async s => {
      for (const an of ['cizimde', 'sahnede']) {
        await s.waitForSelector('html.' + an, { timeout: 30000, state: 'attached' })
        const renk = await s.evaluate(() => {
          const yazi = document.querySelector('#durum-cumle')
          let kutu = yazi
          while (getComputedStyle(kutu).backgroundColor === 'rgba(0, 0, 0, 0)') kutu = kutu.parentElement
          return [getComputedStyle(yazi).color, getComputedStyle(kutu).backgroundColor]
        })
        assert.ok(karsitlik(...renk) >= 4.5, `${an}: ${renk.join(' / ')}`)
      }
    }))

  it('akşam menüsünün yazıları bembeyaz bir görselin üstünde de okunuyor', () =>
    sayfada('hakkimizda.html', { w: 1440, h: 900 }, async s => {
      await s.addStyleTag({
        content: 'body::after { content: ""; position: fixed; inset: 0; z-index: 89; background: #fff }'
      })
      const oranlar = await zemindeKarsitlik(s, '.marka-ad, .menu a, .dil-btn span')
      assert.equal(Object.keys(oranlar).length, 9)
      assert.ok(Math.min(...Object.values(oranlar)) >= 4.5, JSON.stringify(oranlar))
    }))

  it('boş form ilk hataya, gönderilen form teşekkür başlığına odaklanır', () =>
    sayfada('iletisim.html', {}, async s => {
      await s.click('form [type=submit]')
      assert.equal(await odak(s), 'ad')
      await s.fill('#ad', 'Deniz Ak')
      await s.fill('#eposta', 'deniz@example.com')
      await s.selectOption('#konu', { index: 1 })
      await s.fill('#mesaj', 'Merhaba, uygulama hakkında bir sorum var.')
      await s.click('form [type=submit]')
      assert.match(await s.evaluate(() => document.activeElement.textContent), /Teşekkürler, Deniz/)
    }))

  it('olmayan adres 404 sayfasını düzgün açar', () =>
    sayfada('olmayan/bir/adres', {}, async (s, b, cevap) => {
      assert.equal(cevap.status(), 404)
      await s.click('main a[href*="index.html"]')
      await s.waitForURL(SITE + 'index.html')
    }))

  for (const w of [320, 390, 768, 1440])
    it(`${w} pikselde yatay kaydırma yok${w === 390 ? ', düğmeler en az 44 piksel' : ''}`, async () => {
      for (const ad of SAYFALAR)
        await sayfada(ad + '.html', { w, dil: w === 320 ? 'en' : 'tr' }, async s => {
          assert.equal(await s.evaluate(() => document.documentElement.scrollWidth), w, ad)
          if (w !== 390) return
          const kucuk = await s.evaluate(() =>
            [...document.querySelectorAll('button, .dugme, .menu a, .araclar a, input, select, textarea')]
              .filter(e => e.checkVisibility({ visibilityProperty: true }) && !e.disabled)
              .map(e => [(e.closest('label') ?? e).getBoundingClientRect(), e.id || e.textContent.trim()])
              .filter(([k]) => k.width && Math.min(k.width, k.height) < 43.5)
              .map(([k, m]) => `${m} ${Math.round(k.width)}×${Math.round(k.height)}`)
          )
          assert.deepEqual(kucuk, [], ad)
        })
    })

  it('her düğmenin, bağlantının ve alanın ekran okuyucuda bir adı var', async () => {
    const ROL = ['button', 'link', 'slider', 'textbox', 'searchbox', 'combobox', 'checkbox', 'switch', 'radio', 'tab']
    for (const ad of SAYFALAR)
      await sayfada(ad + '.html', {}, async (s, b) => {
        const { nodes } = await (await b.newCDPSession(s)).send('Accessibility.getFullAXTree'),
          adsiz = nodes.filter(n => !n.ignored && ROL.includes(n.role?.value) && !n.name?.value?.trim())
        assert.deepEqual(
          adsiz.map(n => n.role.value),
          [],
          ad
        )
      })
  })

  it('uygulamada oda sayfasının yazıları sığıyor ve akşam görünümünde okunuyor', async () => {
    for (const dil of ['tr', 'en'])
      await sayfada('app.html#/ev/salon', { w: 320, h: 640, dil }, async s => {
        const [kutu, yazi] = await s.evaluate(() =>
          ['.derece', '.derece > span'].map(x => document.querySelector(x).getBoundingClientRect().height)
        )
        assert.ok(yazi <= kutu, `${dil}: yazı ${yazi}, satır ${kutu} piksel`)
        const renk = await s.evaluate(() => [
          getComputedStyle(document.querySelector('.surgu output')).color,
          getComputedStyle(document.querySelector('.surgu')).backgroundColor
        ])
        assert.ok(karsitlik(...renk) >= 4.5, `${dil}: ${renk}`)
      })
  })

  it('İngilizce görünümde Türkçe yazı kalmaz', async () => {
    const OZEL = /Konyaaltı|Kaleiçi|Özdemir|Türkçe/g
    for (const ad of SAYFALAR)
      await sayfada(ad + '.html', { dil: 'en' }, async s => {
        const l = await s.evaluate(() =>
          [...document.querySelectorAll('body *:not(script,style)')].flatMap(e => [
            ...[...e.childNodes].filter(n => n.nodeType === 3 && !e.closest('[aria-hidden]')).map(n => n.data.trim()),
            ...['aria-label', 'alt', 'title', 'placeholder'].map(a => e.getAttribute(a) ?? '')
          ])
        )
        assert.deepEqual(
          l.filter(m => /[çğıöşüÇĞİÖŞÜ]/.test(m.replace(OZEL, ''))),
          [],
          ad
        )
      })
  })

  it('uygulama internetsiz açılır', () =>
    sayfada('app.html', {}, async (s, b) => {
      await s.evaluate(() => navigator.serviceWorker.ready)
      await s.waitForTimeout(500)
      await b.setOffline(true)
      await s.reload({ waitUntil: 'commit' })
      await s.waitForSelector('#uyg .sekmeler', { timeout: 15000 })
    }))

  it('ana dosyası inmeyen sürüm çevrimdışı kopya olarak kurulmaz', async () => {
    const yarim = await sun((yol, soran) => /sw\.js$/.test(soran) && /assets\/app-.*\.js$/.test(yol))
    await sayfada(yarim + 'app.html', {}, async s => {
      await s.waitForTimeout(3000)
      const etkin = await s.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active)
      assert.equal(etkin, false)
    })
  })

  it('uygulama gece yarısını açık geçirince dünkü kayıtların başlığı "Dün" olur', () =>
    sayfada(
      'app.html#/takip/akis',
      { once: s => s.clock.install({ time: new Date(2026, 11, 31, 23, 59, 30) }) },
      async s => {
        const oku = () =>
          s.evaluate(() => [
            document.querySelector('[data-canli]').textContent,
            ...[...document.querySelectorAll('.t-gun h3')].map(e => e.textContent)
          ])
        assert.deepEqual(await oku(), ['bugün 15 kayıt', 'Bugün', 'Dün'])
        await s.clock.runFor(60_000)
        assert.deepEqual(await oku(), ['bugün 0 kayıt', 'Dün', '30 Aralık'])
      }
    ))

  it('Enerji sayfasında gökyüzü fareyle sürüklenince saat de kayar', () =>
    sayfada('enerji.html', { w: 1440, h: 810 }, async s => {
      const dakika = async () => {
        const [sa, dk] = (await s.textContent('#gk-saat')).split(':').map(Number)
        return sa * 60 + dk
      }
      const ilk = await dakika(),
        yon = ilk < 720 ? 1 : -1
      await s.mouse.move(700, 420)
      await s.mouse.down()
      await s.mouse.move(700 + yon * 300, 420, { steps: 20 })
      await s.mouse.up()
      // 1440 piksellik ekran bir gündür, 300 piksel beş saat eder
      const fark = (await dakika()) - ilk
      assert.ok(Math.abs(fark - yon * 300) < 5, `saat ${fark} dakika kaydı`)
    }))
})
