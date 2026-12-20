'use strict';
// EGS PWA worker. Only known public shell files are cached; never cache API or account responses.
const CACHE_PREFIX = 'egs-';
const CACHE_NAME = 'egs-v1-shell';
const SHELL = ['/', '/index.html', '/app.js', '/app.css', '/manifest.webmanifest', '/offline.html', '/icons/egs-icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/').then(shell => shell || caches.match('/offline.html'))));
    return;
  }
  if (!SHELL.includes(url.pathname) || url.search) return;
  event.respondWith(caches.match(request).then(cached => {
    const fresh = fetch(request).then(response => {
      if (response.ok && response.type === 'basic') caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    });
    return cached || fresh;
  }));
});
