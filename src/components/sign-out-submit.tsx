"use client";

import { LogOut } from "lucide-react";
import { clearPageCache } from "./service-worker";

/** Xóa cache trang trước khi gửi form đăng xuất. */
export function SignOutSubmit() {
  return (
    <button
      type="submit"
      onClick={() => void clearPageCache()}
      className="hover:bg-surface hover:text-ink inline-flex items-center gap-1.5 rounded-md px-2 py-1"
    >
      <LogOut className="size-4" aria-hidden />
      Đăng xuất
    </button>
  );
}
