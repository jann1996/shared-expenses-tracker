// Service worker: lets the app open without a connection and load faster.
// The page itself is fetched from the network first, so GitHub updates show up right away.
const V = 'groceries-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // Your own files: network first, saved copy if offline.
    e.respondWith(
      fetch(r)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
          return res;
        })
        .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
    );
  } else if (u.hostname === 'www.gstatic.com' || u.hostname === 'cdnjs.cloudflare.com') {
    // Firebase and Excel libraries: saved after the first load.
    e.respondWith(
      caches.match(r).then(m => m || fetch(r).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
        return res;
      }))
    );
  }
  // Everything else (the Firebase database itself) goes straight to the network.
});
