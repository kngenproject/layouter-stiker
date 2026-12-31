const CACHE = 'sticker-v10';
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const ASSETS = ['./', './index.html', './style.css', './app.js', './manifest.json', './logo-stiker.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS).then(() => c.add(CDN).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('sticker-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function handle(req, url) {
  const cache = await caches.open(CACHE);
  if (url.href === CDN) {
    const hit = await cache.match(CDN);
    if (hit) return hit;
  }
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await cache.match(req) ||
      (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    return hit || Response.error();
  }
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (/\/(ping|save|version\.json)$/.test(url.pathname)) return;
  if (url.origin !== location.origin && url.href !== CDN) return;
  e.respondWith(handle(e.request, url));
});
