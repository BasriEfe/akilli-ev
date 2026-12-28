// Evin hesapları, sahneleri ve kuralları tarayıcı açmadan denenir: npm test
import test from 'node:test'
import assert from 'node:assert/strict'

// Modüller tarayıcı için yazıldı, testte window ve document'ın yalnızca bu kadarı gerekiyor
globalThis.window = globalThis
globalThis.document = { hidden: false, documentElement: {}, querySelectorAll: () => [] }
// Evin kendi kendine işleyen saatleri ve sekmeler arası kanalı testte kurulmaz, yoksa test bitince süreç kapanmaz
globalThis.setInterval = () => 0
delete globalThis.BroadcastChannel

const { ODALAR, CIHAZLAR, CIHAZ, TURLER, turGrubu } = await import('../src/js/core/devices.js')
const { PLAN } = await import('../src/js/core/plan.js')
const { YUK, PIL_KWH, uretim, gun, gunOzet, yil, yilOzet } = await import('../src/js/core/enerji.js')
const ev = await import('../src/js/core/store.js')
const { KURALLAR, kuralEkle, kuralSil, kuralSec, kuralAcik, calistir } = await import('../src/js/core/otomasyon.js')
const { T, sayi, adet } = await import('../src/js/core/i18n.js')
const { HAVA, hava, gunesSaati, saatYaz } = await import('../src/js/core/takip.js')

const { durum, genel, ayarla, guce, guc, odaGucu, toplamGuc, MODLAR, modUygula, geriAl, sifirla } = ev
const topla = l => l.reduce((a, b) => a + b, 0)
const yakin = (a, b, fark = 1e-6) => assert.ok(Math.abs(a - b) <= fark, `${a} ile ${b} birbirine eşit değil`)
// Anlık bilgiler (_ ile başlayanlar ve açılma saati) dışında evin durumu
const resim = () => JSON.stringify(durum, (k, v) => (k[0] === '_' || k === 'acildi' ? undefined : v))

test('Ev ilk açılışta akşam görünümündedir', () => {
  assert.equal(genel.gece, true)
})

test('Ev 9 alan, 346 m² ve 54 cihazdan oluşur', () => {
  assert.equal(Object.keys(ODALAR).length, 9)
  assert.equal(topla(Object.values(ODALAR).map(o => o.m2)), 346)
  assert.equal(CIHAZLAR.length, 54)
  assert.deepEqual(Object.keys(PLAN).sort(), Object.keys(ODALAR).sort())
})

test('Her cihazın benzersiz bir kimliği, odası, türü ve iki dilde adı var', () => {
  assert.equal(new Set(CIHAZLAR.map(c => c.id)).size, CIHAZLAR.length)
  for (const c of CIHAZLAR) {
    assert.ok(ODALAR[c.oda], `${c.id}: ${c.oda} diye bir oda yok`)
    assert.ok(TURLER[turGrubu(c.tur)], `${c.id}: ${c.tur} diye bir tür yok`)
    assert.ok(c.ad[0] && c.ad[1], `${c.id}: adı eksik`)
    assert.equal(CIHAZ[c.id], c)
  }
})

test('Her odada en az bir cihaz var', () => {
  for (const o in ODALAR)
    assert.ok(
      CIHAZLAR.some(c => c.oda === o),
      o
    )
})

test('Elektrik her saat dengede: güneş, pil ve şebeke evin tüketimine eşit', () => {
  for (const hava of ['gunesli', 'bulutlu', 'yagmurlu']) {
    const g = gun(hava)
    for (let s = 0; s < 24; s++) {
      yakin(g.gunes[s] + g.pil[s] + g.sebeke[s], YUK[s])
      assert.ok(g.gunes[s] >= 0 && g.pil[s] >= 0 && g.sebeke[s] >= -1e-9)
      assert.ok(g.doluluk[s] >= 0 && g.doluluk[s] <= 100)
    }
  }
})

test('Güneş gece üretmez, kapalı havada az üretir', () => {
  for (const s of [0, 3, 6, 18, 22]) assert.equal(uretim(s, 'gunesli'), 0)
  const [g, b, y] = ['gunesli', 'bulutlu', 'yagmurlu'].map(h => gunOzet(h).uretim)
  assert.ok(g > b && b > y && y > 0)
})

test('Panel ve pil büyüdükçe şebekeden alınan elektrik azalır', () => {
  const sebeke = (p, k) => topla(yil(p, k).sebeke)
  assert.ok(sebeke(2, PIL_KWH) > sebeke(5.2, PIL_KWH))
  assert.ok(sebeke(5.2, 0) > sebeke(5.2, PIL_KWH))
  yakin(topla(yil(5.2, 0).pil), 0)
  const o = yilOzet()
  assert.ok(o.oz > 0 && o.oz < 100)
})

test('Evin gücü odaların toplamıdır, kapanan cihaz tüketimi düşürür', () => {
  sifirla()
  yakin(toplamGuc(), topla(Object.keys(ODALAR).map(odaGucu)))
  guce('tv', true)
  const acik = toplamGuc(),
    tv = guc('tv')
  assert.ok(tv > 0.5 && tv <= CIHAZ.tv.watt)
  guce('tv', false)
  yakin(acik - toplamGuc(), tv - 0.5) // kapalı televizyon beklemede yarım watt harcar
  ayarla('isik-salon', { on: true, bri: 100 })
  const tam = guc('isik-salon')
  ayarla('isik-salon', { bri: 20 })
  assert.ok(guc('isik-salon') < tam)
})

test('Ocak açılınca aspiratör de çalışır', () => {
  sifirla()
  ayarla('aspirator', { oto: true, on: false })
  guce('ocak', true)
  assert.equal(durum.aspirator.on, true)
  guce('ocak', false)
  assert.equal(durum.aspirator.on, false)
})

test('Altı sahne yalnızca evdeki cihazları değiştirir ve geri alınabilir', () => {
  assert.equal(Object.keys(MODLAR).length, 6)
  for (const ad in MODLAR) {
    sifirla()
    const once = resim(),
      mod = genel.mod
    const kayit = modUygula(ad)
    assert.equal(genel.mod, ad)
    for (const [id, yama] of Object.entries(MODLAR[ad].yap())) {
      assert.ok(durum[id], `${ad}: ${id} diye bir cihaz yok`)
      for (const k in yama) if (k[0] !== '_') assert.deepEqual(durum[id][k], yama[k], `${ad} ${id}.${k}`)
    }
    assert.ok(kayit.n > 0)
    geriAl(kayit)
    assert.equal(resim(), once, ad)
    assert.equal(genel.mod, mod)
  }
})

test('Yazılan kural çalışır, kapatılır ve silinir', () => {
  sifirla()
  guce('tv', false)
  const n = KURALLAR.length,
    k = kuralEkle({ kosul: 'yagmur', hedef: 'tv', ac: true })
  assert.equal(KURALLAR.length, n + 1)
  calistir(k)
  assert.equal(durum.tv.on, true)
  kuralSec(k.id, false)
  assert.equal(kuralAcik(k.id), false)
  kuralSil(k.id)
  assert.equal(KURALLAR.length, n)
})

test('Yazılar seçili dilde gelir, sayılar dile göre yazılır', () => {
  assert.equal(T(['Salon', 'Living Room']), 'Salon')
  assert.equal(sayi(1234.5, 1), '1.234,5')
  assert.equal(adet(1, 'device'), '1 device')
  assert.equal(adet(3, 'device'), '3 devices')
})

test('Güneş batınca hava "güneşli" yazmaz ve dışarısı serinler', () => {
  genel.gece = false
  genel.hava = 'gunesli'
  const ogle = hava(new Date(2026, 11, 29, 12)),
    aksam = hava(new Date(2026, 11, 29, 21))
  assert.deepEqual(ogle, HAVA.gunesli)
  assert.equal(aksam.ad[0], 'Açık')
  assert.ok(aksam.isi < ogle.isi)
  genel.gece = true
  assert.equal(hava(new Date(2026, 11, 29, 12)).ad[0], 'Açık')
  genel.gece = false
})

test('Gün doğumu ve gün batımı saati yılın her günü doğru yazılır', () => {
  for (let g = new Date(2027, 0, 1, 12); g.getFullYear() === 2027; g.setDate(g.getDate() + 1))
    for (const saat of Object.values(gunesSaati(g))) {
      const [s, dk] = saatYaz(saat).split(':').map(Number)
      yakin(s + dk / 60, saat, 0.5 / 60 + 1e-6)
    }
  assert.equal(saatYaz(17.995), '18:00')
  assert.equal(saatYaz(23.995), '00:00')
})
