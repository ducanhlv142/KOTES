"use client";

// Khung bật ra dưới ô nhập (lịch, giờ). Máy tính: thả xuống ngay dưới ô, tự lật lên khi gần đáy
// màn hình. Điện thoại: trượt lên từ đáy như bảng chọn của máy. Bấm ra ngoài hoặc Esc thì đóng.
// Vẽ thẳng vào <body> để không bị khung có hiệu ứng (transform) hay overflow của trang cắt mất.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export function usePopover() {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!anchor.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    // Android: nút/cử chỉ Quay lại đóng bảng chọn thay vì rời trang (mất dữ liệu đang nhập).
    const Watcher = (
      window as Window & { CloseWatcher?: new () => EventTarget & { destroy(): void } }
    ).CloseWatcher;
    const watcher = Watcher ? new Watcher() : null;
    const close = () => setOpen(false);
    watcher?.addEventListener("close", close);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      watcher?.removeEventListener("close", close);
      watcher?.destroy();
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return { open, setOpen, anchor, panel };
}

const MOBILE = 640;
/** Thấp hơn mức này (điện thoại xoay ngang) thì cũng trượt từ đáy, vì thả xuống sẽ ra ngoài màn hình. */
const SHORT = 520;

export function Popover({
  open,
  panel,
  anchor,
  label,
  children,
  width,
  onClose,
}: {
  open: boolean;
  panel: RefObject<HTMLDivElement | null>;
  anchor: RefObject<HTMLDivElement | null>;
  label: string;
  children: ReactNode;
  /** Bề rộng trên máy tính, px. */
  width: number;
  onClose(): void;
}) {
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const [mobile, setMobile] = useState(false);

  const place = useCallback(() => {
    if (!anchor.current) return;
    const small = window.innerWidth < MOBILE || window.innerHeight < SHORT;
    setMobile(small);
    if (small) return;
    const a = anchor.current.getBoundingClientRect();
    const h = panel.current?.offsetHeight ?? 0;
    const up = a.bottom + h + 12 > window.innerHeight && a.top > h + 12;
    const left = Math.max(8, Math.min(a.left, window.innerWidth - width - 8));
    setPos({ top: up ? a.top - h - 8 : a.bottom + 8, left, up });
  }, [anchor, panel, width]);

  useLayoutEffect(() => {
    if (!open) return;
    // Đo lại sau khi khung đã có chiều cao thật, và mỗi khi cuộn hay đổi cỡ cửa sổ.
    const id = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <>
      {mobile ? (
        <div className="fixed inset-0 z-[60] bg-black/55" aria-hidden onClick={onClose} />
      ) : null}
      <div
        ref={panel}
        role="dialog"
        aria-label={label}
        style={mobile ? undefined : { top: pos?.top ?? -9999, left: pos?.left ?? 0, width }}
        className={cn(
          "fixed z-[61] border border-line bg-surface shadow-2xl shadow-black/60",
          mobile
            ? "sheet-up inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-lg overflow-auto rounded-t-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            : cn("popover-in rounded-xl p-3", pos?.up && "origin-bottom-left"),
        )}
      >
        {mobile ? <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden /> : null}
        {children}
      </div>
    </>,
    document.body,
  );
}
