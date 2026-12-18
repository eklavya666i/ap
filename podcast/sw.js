/* Passing Period: keeps the app on the device so it opens without a connection.
   Episodes are saved separately, only when someone taps Save, and survive app updates.
   Written by src/build.py; the version changes with every build. */
const SHELL = 'pperiod-shell-84b95045af8f', AUDIO = 'pperiod-audio';
const FILES = ["./", "index.html", "app.css", "app.js", "archivo.woff2", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "data/classes.json", "data/cyber.json", "art/cyber-1.1.png", "art/cyber-1.2.png", "art/cyber-1.3.png", "art/cyber-1.4.png", "art/cyber-1.5.png", "art/cyber-2.1.png", "art/cyber-2.2.png", "art/cyber-2.3.png", "art/cyber-2.4.png", "art/cyber-3.1.png", "art/cyber-3.2.png", "art/cyber-3.3.png", "art/cyber-3.4.png", "art/cyber-3.5.png", "art/cyber-4.1.png", "art/cyber-4.2.png", "art/cyber-4.3.png", "art/cyber-4.4.png", "art/cyber-5.1.png", "art/cyber-5.2.png", "art/cyber-5.3.png", "art/cyber-5.4.png", "art/cyber-5.5.png", "art/cyber-5.6.png"];

/* Safari will not use a redirected response for a page served from a service worker, so store a clean copy. */
function clean(res) {
  if (!res || !res.redirected) return Promise.resolve(res);
  return res.blob().then(body => new Response(body, {status: res.status, statusText: res.statusText, headers: res.headers}));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(cache => Promise.all(FILES.map(f => fetch(new Request(f, {cache: 'reload'})).then(res => {
    if (!res.ok) throw new Error('Could not save ' + f + ' (' + res.status + ')');
    return clean(res).then(r => cache.put(f, r));
  })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.indexOf('pperiod-shell-') === 0 && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Saved episodes are asked for at saved/... and answered in pieces, because players ask for pieces. */
async function savedAudio(req) {
  const real = new URL(req.url); real.pathname = real.pathname.replace('/saved/', '/audio/');
  const hit = await (await caches.open(AUDIO)).match(real.href);
  if (!hit) return fetch(real.href, {headers: req.headers.get('range') ? {Range: req.headers.get('range')} : {}});
  const blob = await hit.blob(), size = blob.size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return new Response(blob, {headers: {'Content-Type': 'audio/mpeg', 'Content-Length': String(size), 'Accept-Ranges': 'bytes'}});
  let from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  return new Response(blob.slice(from, to + 1, 'audio/mpeg'), {status: 206, headers: {'Content-Type': 'audio/mpeg', 'Content-Length': String(to - from + 1), 'Content-Range': `bytes ${from}-${to}/${size}`, 'Accept-Ranges': 'bytes'}});
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/podcast/saved/')) { e.respondWith(savedAudio(req)); return; }
  if (url.pathname.includes('/podcast/audio/') || url.pathname.endsWith('.xml')) return;      // streaming goes straight to the network
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => c.match('./')).then(hit => hit || fetch(req).then(clean)).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, {ignoreSearch: true})).then(hit => hit || fetch(req)));
});
