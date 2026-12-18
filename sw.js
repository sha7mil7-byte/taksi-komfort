/* Такси Комфорт: работа как приложение. Кэширует только файлы самого сайта (папка taksi-komfort).
   Данные рейсов, GitHub API и всё чужое идут мимо: их здесь не трогаем и не храним. */
const V = 'tk-12', BASE = new URL(self.registration.scope).pathname;
const FILES = ['./', 'index.html', 'admin.html', 'privacy.html', 'config.js?v=12', 'core.js?v=12', 'site.js?v=12', 'admin.js?v=12', 'legal.js?v=12', 'app.js?v=12',
  'golos-cyr.woff2', 'golos-lat.woff2', 'mont-cyr.woff2', 'mont-lat.woff2', 'icon-192.png', 'admin-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;   // чужое — мимо
  if (r.mode !== 'navigate' && !/\.(html|js|woff2|png|webp|webmanifest)$/.test(u.pathname)) return;  // данные (json) и прочее — мимо
  if (r.mode === 'navigate' || /\.html$|\/$/.test(u.pathname)) {                                       // страницы: сначала сеть, без сети — копия
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(u.pathname, c)); } return res; })
      .catch(() => caches.match(u.pathname, { ignoreSearch: true }).then(m => m || caches.match(BASE + 'index.html'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })));
});
