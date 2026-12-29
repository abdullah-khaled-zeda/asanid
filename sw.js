// أسانيد — offline shell. Data files are cached as they are read.
const CACHE = "asanid-v1";
const SHELL = ["./", "./index.html", "./assets/app.css", "./assets/app.js",
  "./assets/views.js", "./assets/views2.js", "./assets/views3.js", "./assets/graph.js",
  "./data/meta.json", "./manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) {
      fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); }).catch(() => {});
      return hit;
    }
    try {
      const r = await fetch(e.request);
      if (r.ok && (url.pathname.includes("/data/") || url.pathname.includes("/assets/"))) cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      if (e.request.mode === "navigate") return cache.match("./index.html");
      throw err;
    }
  })());
});
