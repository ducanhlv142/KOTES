"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useI18n } from "@/i18n/client";

const PHONE = "(max-width: 47.99rem)";
const watchPhone = (change: () => void) => {
  const m = window.matchMedia(PHONE);
  m.addEventListener("change", change);
  return () => m.removeEventListener("change", change);
};
const usePhone = () =>
  useSyncExternalStore(
    watchPhone,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

/** Bảng cạnh cây gia phả: bên phải khung trên máy tính, trượt từ đáy lên trên điện thoại. */
export function SidePanel({
  label,
  onClose,
  returnTo,
  children,
}: {
  label: string;
  onClose: () => void;
  /** Phần tử nhận lại con trỏ bàn phím khi đóng. */
  returnTo: string;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const phone = usePhone();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  useEffect(() => {
    const el = panel.current;
    return () => {
      if (el?.contains(document.activeElement))
        document.querySelector<HTMLElement>(returnTo)?.focus();
    };
  }, [returnTo]);

  const body = (
    <aside
      ref={panel}
      aria-label={label}
      className="tree-panel fixed inset-x-0 bottom-0 z-40 max-h-[52dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black md:absolute md:inset-x-auto md:inset-y-2 md:right-2 md:z-10 md:max-h-none md:w-[21rem] md:rounded-2xl"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.tree.close}
        className="absolute top-3.5 right-3 grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
      >
        <X className="size-5" aria-hidden />
      </button>
      {children}
    </aside>
  );
  // Điện thoại: gắn thẳng vào <body>, vì khung trang có hiệu ứng nên "fixed" bên trong bị nhốt trong khung.
  return phone ? createPortal(body, document.body) : body;
}
