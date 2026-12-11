"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

export function DeleteEventButton({
  action,
  title,
}: {
  action: () => Promise<void>;
  title: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(`Xóa "${title}"? Không khôi phục được.`)) start(() => action());
      }}
      className="text-son hover:bg-son-soft inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm disabled:opacity-50"
    >
      <Trash2 className="size-4" aria-hidden />
      {pending ? "Đang xóa…" : "Xóa sự kiện"}
    </button>
  );
}
