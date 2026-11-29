const CACHE_NAME = 'roadmap-studio-shell-v9';
const APP_SHELL = ['./', './index.html', './styles.css', './app.js', './data/curriculum.json', './manifest.webmanifest', './assets/icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('roadmap-studio-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy)); return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy)); return response;
  })));
});

// The scheduler Cloud Function sends data-only FCM messages. This handler turns them into notifications.
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || 'Your daily roadmap is ready.' }; }
  const data = payload.data || payload;
  const title = data.title || 'Your daily roadmap reminder';
  const options = {
    body: data.body || 'Open your tracker to view today’s tasks.',
    icon: './assets/icon.svg',
    badge: './assets/icon.svg',
    data: { url: data.url || './' },
    tag: data.tag || 'roadmap-daily-reminder',
    renotify: false
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destination = new URL(event.notification.data?.url || './', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const matching = windows.find(client => client.url.startsWith(self.location.origin));
    if (matching) { await matching.focus(); if ('navigate' in matching) await matching.navigate(destination); }
    else await self.clients.openWindow(destination);
  })());
});
