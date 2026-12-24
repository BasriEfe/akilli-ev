// Uygulama internetsiz de açılsın: yalnızca app.html ve kullandığı dosyalar saklanır
const AD = 'akilli-ev-__SURUM__',
  ACILIS = __ACILIS__, // sayfa, betik, stil ve yazı tipleri: biri eksikse uygulama açılmaz
  GORSEL = __GORSEL__ // eksik kalan görsel açılışı engellemez, internet varken yine gelir
const YOL = new Set([...ACILIS, ...GORSEL].map(x => new URL(x, self.registration.scope).pathname))
const taze = x => new Request(x, { cache: 'reload' })
// Açılış dosyalarından biri inmezse kurulum iptal olur ve önceki sürüm çalışmaya devam eder
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(AD)
      .then(c => c.addAll(ACILIS.map(taze)).then(() => Promise.allSettled(GORSEL.map(x => c.add(taze(x))))))
      .then(() => self.skipWaiting())
  )
)
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(l => Promise.all(l.filter(x => x.startsWith('akilli-ev-') && x !== AD).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  )
)
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || !YOL.has(u.pathname)) return
  const sakli = () => caches.open(AD).then(c => c.match(u.pathname))
  // Sayfa önce ağdan gelir (güncel kalır), dosyalar önce önbellekten
  e.respondWith(
    e.request.mode === 'navigate' ? fetch(e.request).catch(sakli) : sakli().then(r => r || fetch(e.request))
  )
})
