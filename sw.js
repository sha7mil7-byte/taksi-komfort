/* Такси Комфорт: работа как приложение. Кэширует только файлы самого сайта (папка taksi-komfort).
   Данные рейсов (json), GitHub API и всё чужое идут мимо: их здесь не трогаем и не храним.
   При каждом обновлении сайта поднимать V и ?v= здесь и во всех html. */
const V = 'tk-13', BASE = new URL(self.registration.scope).pathname;
const FILES = ['./', 'index.html', 'admin.html', 'privacy.html', 'app.html', 'admin-app.html',
  'config.js?v=13', 'core.js?v=13', 'site.js?v=13', 'admin.js?v=13', 'legal.js?v=13', 'app.js?v=13', 'install.js?v=13',
  'golos-cyr.woff2', 'golos-lat.woff2', 'mont-cyr.woff2', 'mont-lat.woff2', 'icon-192.png', 'admin-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));   // мимо кэша браузера: только свежие файлы
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
const save = (key, res) => res && res.ok ? caches.open(V).then(x => x.put(key, res.clone())).then(() => res, () => res) : res;   // положить в копию, вернуть ответ
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;   // чужое — мимо
  if (r.mode !== 'navigate' && !/\.(html|js|woff2|png|webp|jpg|webmanifest)$/.test(u.pathname)) return;  // данные (json) и прочее — мимо
  if (r.mode === 'navigate' || /\.html$|\/$/.test(u.pathname)) {                                       // страницы: сначала сеть (4 с), без сети — копия
    const key = u.pathname, copy = () => caches.match(key, { ignoreSearch: true }).then(m => m || caches.match(BASE + (/\/admin/.test(key) ? 'admin.html' : 'index.html')));
    const net = fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).then(res => save(key, res)); e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(done => {
      let over = false; const finish = x => { if (!over && x) { over = true; done(x); } };
      const t = setTimeout(() => copy().then(finish), 4000);                                          // слабая связь: не ждём вечно
      net.then(res => { clearTimeout(t); finish(res); }, () => { clearTimeout(t); copy().then(m => finish(m || Response.error())); });
    }));
    return;
  }
  if (/\.js$|\.woff2$/.test(u.pathname)) {                                                            // код и шрифты: с номером версии — сначала копия
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => save(r, res))));
    return;
  }
  const fresh = fetch(r, { cache: 'no-cache' }).then(res => save(r, res));                             // картинки, значки, манифест: копия сразу, свежая — в фоне
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(r).then(m => m || fresh));
});
