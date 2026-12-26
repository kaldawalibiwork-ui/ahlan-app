/* يعمل الموقع والأدلة بلا إنترنت بعد أول فتح */
const V = 'ahlan-{{ver}}', KEEP = 'ahlan-files', PRE = {{pre}};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(PRE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== KEEP).map(x => caches.delete(x)))).then(() => caches.open(KEEP)).then(c => c.keys().then(q => Promise.all(q.filter(r => { const p = new URL(r.url).pathname; return p.startsWith('/a/') && !PRE.includes(p); }).map(r => c.delete(r))))).then(() => self.clients.claim())));
const wait = (p, ms) => new Promise((ok, no) => { p.then(ok, no); setTimeout(() => no(new Error('slow')), ms); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')) return;
  if (e.request.mode === 'navigate') { const home = u.pathname === '/'; e.respondWith(wait(fetch(e.request), 5000).catch(() => caches.match(home ? '/' : '/shell'))); return; }
  /* الملفات ذات البصمة لا تتغير أبدا: من الجهاز أولا */
  if (/^\/(a|i)\//.test(u.pathname)) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(h => h || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(KEEP).then(k => k.put(e.request, c)); } return r; })));
});
