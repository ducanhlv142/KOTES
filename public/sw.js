// KOTES service worker — cache tay, không phụ thuộc thư viện.
// - Trang (navigate): mạng trước, lưu bản sao; mất mạng thì trả bản đã lưu hoặc /offline.
// - Tài nguyên tĩnh /_next/static, /brand (logo), font: cache trước (tên file đã có hash).
// - API đọc (/api/agenda, /api/holidays): mạng trước, mất mạng dùng bản đã lưu.
const VERSION = "v4";
const STATIC = `kotes-static-${VERSION}`;
const PAGES = `kotes-pages-${VERSION}`;
const DATA = `kotes-data-${VERSION}`;
const PRECACHE = [
  "/offline",
  "/convert",
  "/manifest.webmanifest",
  "/brand/icon-192.png",
  "/brand/icon-512.png",
  "/brand/kuvko-symbol-on-dark.svg",
  "/brand/kuvko-logo-horizontal-on-dark.svg",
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

// Máy chủ tắt nhưng đường hầm (Tailscale, Cloudflare) còn sống: nhận trang lỗi 502-530 thay vì mất mạng.
function serverDown(res) {
  return res.status >= 502;
}

const SLOW_MS = 8000;

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request, { ignoreVary: true });
  const network = fetch(request).then((res) => {
    if (serverDown(res)) throw new Error("server down");
    if (cacheable(res)) cache.put(request, res.clone());
    return res;
  });
  try {
    if (!saved) return await network;
    // Đã có bản lưu thì chỉ chờ một lúc, mạng về sau vẫn cập nhật bản lưu.
    let timer;
    const slow = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("slow")), SLOW_MS);
    });
    network.catch(() => {});
    return await Promise.race([network, slow]).finally(() => clearTimeout(timer));
  } catch {
    if (saved) return saved;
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
  // Không lưu trang đăng nhập (link xác nhận mang token trong địa chỉ).
  if (url.pathname.startsWith("/api/auth") || url.pathname.startsWith("/signin")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES, "/offline"));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/")) {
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

// ───── Web Push ─────
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "KOTES", body: event.data ? event.data.text() : "" };
  }
  const actions = data.dispatchId
    ? [
        { action: "snooze", title: data.actions?.snooze || "Nhắc lại sau 1 giờ" },
        { action: "done", title: data.actions?.done || "Đã chuẩn bị xong" },
      ]
    : [];
  event.waitUntil(
    self.registration.showNotification(data.title || "KOTES", {
      body: data.body || "",
      icon: "/brand/icon-192.png",
      badge: "/brand/icon-192.png",
      tag: data.tag,
      renotify: Boolean(data.tag),
      lang: data.lang || "vi",
      data: { url: data.url || "/dashboard", dispatchId: data.dispatchId },
      actions,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  const { url, dispatchId } = event.notification.data || {};
  event.notification.close();
  if (dispatchId && (event.action === "snooze" || event.action === "done")) {
    const body = event.action === "snooze" ? { action: "snooze", minutes: 60 } : { action: "done" };
    event.waitUntil(
      fetch(`/api/dispatches/${encodeURIComponent(dispatchId)}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => {}),
    );
    return;
  }
  // Mở app: dùng lại cửa sổ KOTES đang mở nếu có.
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      const target = new URL(url || "/dashboard", self.location.origin).href;
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin && "focus" in w) {
          return w.navigate(target).then((c) => (c || w).focus());
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
