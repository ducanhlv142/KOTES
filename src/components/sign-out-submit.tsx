"use client";

import { LogOut } from "lucide-react";
import { clearPageCache } from "./service-worker";
import { useI18n } from "@/i18n/client";

/** Xóa cache trang trước khi gửi form đăng xuất. */
export function SignOutSubmit() {
  const { t } = useI18n();
  return (
    <button
      type="submit"
      onClick={() => void clearPageCache()}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-surface hover:text-ink"
    >
      <LogOut className="size-4" aria-hidden />
      {t.common.signOut}
    </button>
  );
}
