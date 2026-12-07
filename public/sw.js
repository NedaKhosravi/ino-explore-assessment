const CACHE = "ino-shell-v1";
const CORE = ["/offline.html", "/icons/icon.svg", "/icons/icon-192.png",
  "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
  // Normal activation avoids replacing the worker underneath an open app.
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("ino-shell-") && key !== CACHE)
    .map(key => caches.delete(key)))));
});

async function navigation(request) {
  try {
    const response = await fetch(request);
    if (response.status < 500) return response;
  } catch { /* The precached document works without React or network assets. */ }
  return (await caches.open(CACHE)).match("/offline.html");
}

async function staticAsset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    // A storage/quota error must not turn a successful fetch into a failed request.
    try { await cache.put(request, response.clone()); } catch { /* Best effort. */ }
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
    request.headers.get("RSC") || request.headers.get("Next-Router-Prefetch") ||
    url.searchParams.has("_rsc")) return;
  if (request.mode === "navigate") {
    event.respondWith(navigation(request));
    return;
  }
  // Only immutable production chunks and our small local shell are eligible.
  // Development HMR/webpack and image optimization/API responses bypass this.
  const immutable = url.pathname.startsWith("/_next/static/") &&
    !/development|webpack|hot-update|\[turbopack\]/i.test(url.pathname) &&
    /\/(?:turbopack-)?(?:[a-z0-9][a-z0-9_]{11,15}|[a-f0-9]{8,}(?:-[a-f0-9]+)?)\.(?:js|css|woff2?)$/.test(url.pathname);
  if (immutable || CORE.includes(url.pathname)) event.respondWith(staticAsset(request));
});
