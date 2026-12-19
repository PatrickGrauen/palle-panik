// Offline-cache til Palle Panik. Siden hentes fra nettet, når der er forbindelse (så man altid får den nyeste
// version), ellers bruges den gemte kopi. VERSION skiftes automatisk af tools/splice.py ved hver bygning.
const VERSION = "pp-20261219050508";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "fonts/bricolage-grotesque-latin.woff2", "fonts/dm-sans-latin.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Nettet bruges først, så man altid får den nyeste version. Svarer nettet ikke inden 3 sekunder
// (fx svag forbindelse i et sommerhus), bruges den gemte kopi med det samme, og nettet opdaterer cachen bagefter.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  });
  const cached = () => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"));
  const slow = new Promise(res => setTimeout(res, 3000)).then(cached).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => cached()));
  e.waitUntil(net.catch(() => {}));
});
