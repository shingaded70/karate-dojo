const CACHE = 'dojo-shell-v2';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './progress.js', './install.js'];
const urls = new Set(SHELL.map(p => new URL(p, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k === 'dojo-v1' || (k.startsWith('dojo-shell-') && k !== CACHE)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate' && (url.pathname === new URL('./', self.registration.scope).pathname || url.pathname === new URL('./index.html', self.registration.scope).pathname)) {
    event.respondWith(fetch(request).then(response => response.ok ? response : caches.open(CACHE).then(c => c.match('./index.html'))).catch(() => caches.open(CACHE).then(c => c.match('./index.html'))));
  } else if (urls.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(c => c.match(request).then(cached => cached || fetch(request))));
  }
});
