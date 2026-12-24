"use client";

import { useEffect } from "react";

const KEY = "kotes-session-ping";

/** Mỗi ngày một lần xin máy chủ gia hạn cookie phiên, để người dùng thường xuyên không bị đăng xuất. */
export function SessionKeepAlive() {
  useEffect(() => {
    try {
      if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) < 86_400_000) return;
      fetch("/api/auth/session", { cache: "no-store" })
        .then(async (r) => {
          await r.arrayBuffer(); // đọc hết để trình duyệt đóng kết nối
          if (r.ok) localStorage.setItem(KEY, String(Date.now()));
        })
        .catch(() => {});
    } catch {
      // Trình duyệt chặn localStorage: bỏ qua.
    }
  }, []);
  return null;
}
