"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

/** Chia sẻ một dòng chữ qua bảng chia sẻ của máy (Zalo, tin nhắn…); không có thì chép vào bộ nhớ tạm. */
export function ShareText({
  text,
  label,
  copied,
}: {
  text: string;
  label: string;
  copied: string;
}) {
  const [done, setDone] = useState(false);
  async function share() {
    if (navigator.share) {
      // Người dùng đóng bảng chia sẻ thì trình duyệt báo lỗi: bỏ qua.
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text);
    setDone(true);
    setTimeout(() => setDone(false), 4000);
  }
  return (
    <>
      <button
        type="button"
        onClick={() => void share()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:border-ink"
      >
        <Share2 className="size-4" aria-hidden />
        {label}
      </button>
      {done ? (
        <p
          role="status"
          className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-sm rounded-lg bg-surface-2 p-3 text-center text-sm shadow-lg md:bottom-8"
        >
          {copied}
        </p>
      ) : null}
    </>
  );
}
