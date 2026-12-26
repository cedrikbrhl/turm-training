// Turm-Training: funktioniert ohne Netz. Immer zuerst frisch aus dem Netz,
// sonst (oder nach 3 Sekunden) der gespeicherte Stand. GitHub-Abgleich bleibt unberührt.
const CACHE = 'turm-training-v2-25';
const CORE = ['./', 'index.html', 'app.css', 'app.js', 'logic.js', 'sync.js', 'plans.js', 'figures.js', 'run.js', 'blatt.js', 'leiste.js', 'duo-512.png', 'manifest.webmanifest', 'duo-180.png', 'duo-favicon.png'];
const WAIT_MS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('turm-training-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fresh(req));
});

async function fresh(req) {
  const cache = await caches.open(CACHE);
  const kept = () => cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const slow = new Promise((ok) => setTimeout(ok, WAIT_MS)).then(async () => (await kept()) || net);
  try {
    return await Promise.race([net, slow]);
  } catch (err) {
    return (await kept()) || Response.error();
  }
}
