'use strict';
const scopeURL = self.registration.scope;
const cacheName = 'learn-turkana:' + scopeURL + ':v1';
const page = new URL('index.html', scopeURL).href;
const files = ['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
  .map(file => new URL(file, scopeURL).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = url.hash = '';
  const key = url.href === scopeURL ? page : url.href;
  if (!files.includes(key)) return;
  const cached = caches.open(cacheName).then(cache => cache.match(key)).catch(() => null);
  const online = fetch(key, {cache:'no-cache'}).then(async response => {
    if (response.ok && !response.redirected) {
      const copy = response.clone();
      try { await (await caches.open(cacheName)).put(key, copy); } catch {}
    } else return (await cached) || response;
    return response;
  }).catch(() => cached);
  event.waitUntil(online.then(() => {}));
  event.respondWith((async () => {
    const saved = await cached;
    if (!saved) return (await online) || Response.error();
    return Promise.race([online, new Promise(resolve => setTimeout(() => resolve(saved), 2500))]);
  })());
});
