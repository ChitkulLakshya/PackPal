/* Service worker template. vite.config.ts fills in the version and file list and writes it to /sw.js. */
const CACHE = "packpal-__VERSION__";
const FILES = __FILES__;

self.addEventListener("install", (event) => {
  // No skipWaiting: pages that are open keep the files of the version they were loaded with.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("packpal-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Weather, maps and the PackPal API always go straight to the network.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/index.html")));
    return;
  }
  // Module scripts send an Origin header, so a host that answers with "Vary: Origin" would never match.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
});
