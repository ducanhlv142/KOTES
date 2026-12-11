"use client";

import { useEffect } from "react";

/** Đăng ký service worker (chỉ bản production để không đụng HMR khi dev). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Không chặn app nếu trình duyệt từ chối.
    });
  }, []);
  return null;
}

/** Xóa trang đã cache (gọi khi đăng xuất để người sau không xem được dữ liệu cũ). */
export async function clearPageCache() {
  if (!("caches" in window)) return;
  const keys = await caches.keys();
  await Promise.all(
    keys
      .filter((k) => k.startsWith("kotes-pages") || k.startsWith("kotes-data"))
      .map((k) => caches.delete(k)),
  );
}
