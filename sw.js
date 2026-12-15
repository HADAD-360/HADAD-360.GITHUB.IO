// HADAD-360 2.8: offline storefront. Do not cache contact, sign-in, or admin network requests.
const scope = new URL(self.registration.scope);
const prefix = `HADAD-360:${scope.pathname}:`;
const cacheName = `${prefix}2.8`;
const shell = ['./', './index.html', './styles.css', './manifest.json', './app.js', './default-data.js', './firebase-config.js',
  './icon.svg', './icon.png', './icon-512.png', './1.jpg', './2.jpg', './3.jpg'];
const localFiles = new Set(shell.map(path => new URL(path, scope).pathname));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      await cache.addAll(shell.map(path => new Request(new URL(path, scope), {cache: 'reload'})));
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !localFiles.has(url.pathname)) return;
  const key = new URL(url.pathname, scope);
  event.respondWith((async () => {
    try {
      const response = await fetch(request, {cache: 'no-cache'});
      if (response.ok || response.status < 500) return response;
    } catch { /* Offline or an unavailable connection: use the installed release. */ }
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || Response.error();
  })());
});
