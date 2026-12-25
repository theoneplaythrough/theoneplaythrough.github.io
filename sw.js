// Service worker for the TheOnePlayThrough web app.
// Pages, data, CSS and JS: network first (always fresh), cached copy when offline.
// Icons/images: cached, refreshed in the background. YouTube and other sites are never cached.
const CACHE = "top-v7";
const CORE = ["./", "index.html", "site.css?v=2", "app.js", "data/games.js", "data/details.js", "data/poll.js",
  "contact.html", "faq.html", "app.html", "logo.jpg?v=2", "icons/icon-192.png?v=2", "offline.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  const fresh = req.mode === "navigate" || /\.(html|js|css)$/.test(url.pathname) || url.pathname.includes("/data/");
  if (fresh) {
    e.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === "navigate" ? caches.match("offline.html") : undefined)))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => cached);
      return cached || net;
    })
  );
});
