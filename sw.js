// أسانيد — offline shell.
// The app shell is network-first: an online visitor always gets the current deploy.
// Data files are cache-first: big, and offline reading matters more than freshness.
const CACHE = "asanid-v11";
const SHELL = ["./", "./index.html", "./assets/app.css", "./assets/app.js",
  "./assets/views.js", "./assets/views2.js", "./assets/views3.js", "./assets/graph.js",
  "./assets/worship.js", "./assets/quran.js", "./assets/seerah.js", "./assets/hijri.js",
  "./assets/weak.js", "./assets/fiqh.js", "./assets/kunyas.js",
  "./data/meta.json", "./manifest.webmanifest",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("message", e => { if (e.data === "skip-waiting") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isData = url.pathname.includes("/data/");
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isData) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) {
        fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); }).catch(() => {});
        return hit;
      }
      try {
        const r = await fetch(e.request);
        if (r.ok) cache.put(e.request, r.clone());
        return r;
      } catch (err) { throw err; }
    }
    try {
      // the document itself is never served from the HTTP cache: a new deploy must
      // reach the reader on the next open, not ten minutes later
      const opts = e.request.mode === "navigate" ? { cache: "no-store" } : { cache: "no-cache" };
      const r = await fetch(e.request, opts);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === "navigate") {
        const shell = await cache.match("./index.html");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
