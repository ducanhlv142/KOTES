"use client";

import { useSyncExternalStore } from "react";
import { X } from "lucide-react";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function hiddenUntil(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? 0);
  } catch {
    return 0;
  }
}

/** Thẻ nhắc nhẹ, bấm × thì ẩn trên máy này trong `days` ngày. */
export function Dismissible({
  id,
  days,
  label,
  className,
  children,
}: {
  id: string;
  days: number;
  /** Nhãn nút ẩn cho trình đọc màn hình. */
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const key = `kotes-hide-${id}`;
  // Máy chủ coi như đang ẩn, để người đã ẩn không thấy thẻ nháy lên.
  const visible = useSyncExternalStore(
    subscribe,
    () => hiddenUntil(key) < Date.now(),
    () => false,
  );
  if (!visible) return null;
  return (
    <div className={`relative rounded-xl bg-surface p-4 pr-11 text-sm ${className ?? ""}`}>
      {children}
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          try {
            localStorage.setItem(key, String(Date.now() + days * 86_400_000));
          } catch {
            // Không lưu được thì lần sau hiện lại.
          }
          listeners.forEach((fn) => fn());
        }}
        className="tap absolute top-3 right-3 rounded-md p-1 text-muted hover:text-ink"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
