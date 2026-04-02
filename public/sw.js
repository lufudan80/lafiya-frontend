const CACHE_NAME = 'lafiya-v1';
const urlsToCache = ['/', '/index.html', '/analytics', '/family-hub'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Lafiya Storage: Shielding Core Assets...');
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => response || fetch(event.request))
  );
});
