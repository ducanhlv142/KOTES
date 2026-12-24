"use client";

import { useEffect, useState } from "react";
import { CloudOff } from "lucide-react";
import { useI18n } from "@/i18n/client";

/**
 * Báo khi đang xem bản đã lưu trên máy (mất mạng, hoặc máy chạy KOTES đang tắt).
 * Trang vừa tải mà ghi giờ dựng đã cũ thì là bản lưu; hỏi /api/health cho chắc rồi mới báo.
 */
export function SavedCopyBanner({ renderedAt }: { renderedAt: number }) {
  const { t } = useI18n();
  const [down, setDown] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      let ok = false;
      try {
        const r = await fetch("/api/health", { cache: "no-store" });
        await r.arrayBuffer();
        ok = r.ok;
      } catch {
        // Không tới được máy chủ.
      }
      if (alive) setDown(!ok);
    };
    if (!navigator.onLine || Math.abs(Date.now() - renderedAt) > 60_000) void check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      alive = false;
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, [renderedAt]);

  if (!down) return null;
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-kim-soft px-4 py-3 text-sm"
    >
      <CloudOff className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{t.offline.savedCopy}</span>
      <button
        type="button"
        onClick={() => location.reload()}
        className="font-semibold text-accent-ink underline underline-offset-4"
      >
        {t.offline.retry}
      </button>
    </div>
  );
}
