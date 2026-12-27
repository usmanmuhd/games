// Offline support for every game in games.js. Fresh files when online, saved ones when the network is slow or gone.
importScripts('/games.js');
const CACHE = 'games-v2', FONTS = 'https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400..800&display=swap';
const FILES = ['/', '/games.js', '/home.js', '/manifest.webmanifest', '/shared/base.css', '/shared/game.css', '/shared/shell.js', '/icons/icon.svg', '/icons/icon-192.png',
  ...GAMES.flatMap(g => g.files.map(f => `/${g.id}/${f}`))];

// The fonts are a nicety, so a failure here never blocks installing.
async function saveFonts(cache) {
  try {
    const css = await fetch(FONTS), text = await css.clone().text();
    await cache.put(FONTS, css);
    await cache.addAll([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]));
  } catch {}
}
addEventListener('install', e => {
  skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await saveFonts(c) }));
});
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await clients.claim();
})()));

async function fresh(req) {
  const cache = await caches.open(CACHE), saved = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' })).then(async r => { if (r.ok && !r.redirected) await cache.put(req, r.clone()); return r });
  if (!saved) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(r, 2500, saved))]);
}
addEventListener('fetch', e => {
  const { request: req } = e, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) e.respondWith(fresh(req));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.host)) e.respondWith(caches.match(req.url).then(r => r || fetch(req)));
});
