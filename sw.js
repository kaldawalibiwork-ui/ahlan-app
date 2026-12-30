/* يفتح أهلا بلا إنترنت بعد أول زيارة. الجديد من الشبكة أولا، ولا يلمس الصفحات الأخرى */
const V = 'ahlan-pages-1', HOME = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.add(new Request(HOME, { cache: 'reload' }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ahlan-pages-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), full = u.href; u.search = ''; u.hash = '';
  if (u.href === HOME + 'pwa/house-360.bin') return e.respondWith(caches.open(V).then(c => c.match(full).then(m => m || fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(c.keys().then(a => Promise.all(a.filter(x => x.url.startsWith(u.href)).map(x => c.delete(x)))).then(() => c.put(full, k))); } return r; }))));
  if (e.request.mode !== 'navigate' || (u.href !== HOME && u.href !== HOME + 'index.html')) return;
  const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(k => k.put(HOME, c))); } return r; });
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))]).catch(() => caches.open(V).then(c => c.match(HOME)).then(r => r || net)));
});
