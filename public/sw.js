// KOTES service worker — cache tay, không phụ thuộc thư viện.
// - Trang (navigate): mạng trước, lưu bản sao; mất mạng thì trả bản đã lưu hoặc /offline.
// - Tài nguyên tĩnh /_next/static, /icons, font: cache trước (tên file đã có hash).
// - API đọc (/api/agenda, /api/holidays): mạng trước, mất mạng dùng bản đã lưu.
const VERSION = "v1";
const STATIC = `kotes-static-${VERSION}`;
const PAGES = `kotes-pages-${VERSION}`;
const DATA = `kotes-data-${VERSION}`;
const PRECACHE = [
  "/offline",
  "/convert",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("kotes-") && !k.endsWith(VERSION))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function cacheable(res) {
  return res && res.ok && res.type === "basic" && !res.redirected;
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (cacheable(res)) cache.put(request, res.clone());
    return res;
  } catch {
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    if (fallbackUrl) {
      // Chuyển hướng (không trả HTML của /offline dưới URL khác, kẻo router Next lệch trang).
      if (new URL(request.url).pathname === fallbackUrl) {
        const fb = await caches.match(fallbackUrl);
        if (fb) return fb;
      } else {
        return Response.redirect(fallbackUrl, 302);
      }
    }
    return Response.error();
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (cacheable(res)) (await caches.open(STATIC)).put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/auth") || url.pathname === "/signin") return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES, "/offline"));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (url.pathname === "/api/agenda" || url.pathname === "/api/holidays") {
    event.respondWith(networkFirst(request, DATA));
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "clear-user-cache") {
    event.waitUntil(caches.delete(PAGES).then(() => caches.delete(DATA)));
  }
});
