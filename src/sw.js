// Uygulama internetsiz de açılsın: yalnızca app.html ve kullandığı dosyalar saklanır
const AD = 'akilli-ev-__SURUM__',
  LISTE = __LISTE__
const YOL = new Set(LISTE.map(x => new URL(x, self.registration.scope).pathname))
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(AD)
      .then(c => Promise.all(LISTE.map(x => c.add(new Request(x, { cache: 'reload' })).catch(() => {}))))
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
  // Sayfa önce ağdan gelir (güncel kalır), dosyalar önce önbellekten
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match(u.pathname)))
  e.respondWith(
    caches
      .open(AD)
      .then(c => c.match(u.pathname))
      .then(r => r || fetch(e.request))
  )
})
