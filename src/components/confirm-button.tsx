"use client";

import { useTransition } from "react";

/** Nút gọi server action sau khi người dùng xác nhận (dùng cho thao tác không hoàn tác được). */
export function ConfirmButton({
  action,
  message,
  label,
}: {
  action: () => Promise<void>;
  message: string;
  label: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(message)) start(() => action());
      }}
      className="rounded-md px-3 py-1.5 text-sm text-son hover:bg-son-soft disabled:opacity-50"
    >
      {pending ? "Đang xử lý…" : label}
    </button>
  );
}
