"use client";

import { useCallback, useEffect, useRef } from "react";

export interface View {
  x: number;
  y: number;
  s: number;
}

export const MIN_ZOOM = 0.18;
export const MAX_ZOOM = 1.8;
const clamp = (s: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s));

/**
 * Kéo, cuộn và chụm hai ngón để xem một mặt phẳng lớn. Vị trí ghi thẳng vào biến CSS của khung nên kéo
 * không phải vẽ lại React.
 * `box` là vùng có nội dung, để không kéo lạc ra chỗ trống.
 */
export function usePanZoom(box: { x: number; y: number; width: number; height: number }) {
  const { x: left, y: top, width, height } = box;
  const frameRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View>({ x: 0, y: 0, s: 1 });
  const glide = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dragged = useRef(false);

  const apply = useCallback(
    (next: View, smooth = false) => {
      const el = frameRef.current;
      if (!el) return;
      const { clientWidth: w, clientHeight: h } = el;
      const s = clamp(next.s);
      // Luôn giữ ít nhất một góc cây trong khung.
      const keep = Math.min(120, w / 3, h / 3);
      const x = Math.min(w - keep - left * s, Math.max(keep - (left + width) * s, next.x));
      const y = Math.min(h - keep - top * s, Math.max(keep - (top + height) * s, next.y));
      viewRef.current = { x, y, s };
      clearTimeout(glide.current);
      if (smooth) {
        el.dataset.glide = "";
        glide.current = setTimeout(() => delete el.dataset.glide, 450);
      } else delete el.dataset.glide;
      el.style.setProperty("--tx", String(x));
      el.style.setProperty("--ty", String(y));
      el.style.setProperty("--s", String(s));
    },
    [left, top, width, height],
  );

  /** Phóng quanh một điểm trong khung (mặc định: giữa khung). */
  const zoomBy = useCallback(
    (factor: number, at?: { x: number; y: number }, smooth = false) => {
      const el = frameRef.current;
      if (!el) return;
      const p = at ?? { x: el.clientWidth / 2, y: el.clientHeight / 2 };
      const v = viewRef.current;
      const s = clamp(v.s * factor);
      const k = s / v.s;
      apply({ s, x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k }, smooth);
    },
    [apply],
  );

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const fingers = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 };
    const at = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const outside = (e: Event) => (e.target as Element).closest("[data-still]") !== null;

    const down = (e: PointerEvent) => {
      if (outside(e) || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (fingers.size === 0) {
        dragged.current = false;
        start = at(e);
      }
      fingers.set(e.pointerId, at(e));
    };
    const move = (e: PointerEvent) => {
      const prev = fingers.get(e.pointerId);
      if (!prev) return;
      const now = at(e);
      // Rung tay vài điểm ảnh vẫn là bấm, chưa phải kéo.
      if (!dragged.current && Math.hypot(now.x - start.x, now.y - start.y) < 6 && fingers.size < 2)
        return;
      if (!dragged.current) {
        dragged.current = true;
        el.dataset.grabbing = "";
        for (const id of fingers.keys()) el.setPointerCapture(id);
      }
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      fingers.set(e.pointerId, now);
      const v = viewRef.current;
      if (!other) return apply({ ...v, x: v.x + now.x - prev.x, y: v.y + now.y - prev.y });
      const before = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
      const after = Math.hypot(now.x - other.x, now.y - other.y) || 1;
      const mid = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 };
      zoomBy(after / before, mid);
      const z = viewRef.current;
      apply({ ...z, x: z.x + (now.x - prev.x) / 2, y: z.y + (now.y - prev.y) / 2 });
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (fingers.size === 0) delete el.dataset.grabbing;
    };
    // Thả tay sau khi kéo thì trình duyệt vẫn báo "bấm" vào thẻ dưới tay: chặn lại.
    const click = (e: MouseEvent) => {
      if (!dragged.current || outside(e)) return;
      dragged.current = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const wheel = (e: WheelEvent) => {
      if (outside(e)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : 1;
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const v = viewRef.current;
        const dx = (e.deltaX || e.deltaY) * unit;
        apply({ ...v, x: v.x - dx });
      } else zoomBy(Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0016)), at(e));
    };
    // Nhảy bằng phím Tab tới thẻ ngoài khung: trình duyệt tự cuộn khung, làm lệch toạ độ.
    const scroll = () => {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("scroll", scroll);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("scroll", scroll);
      clearTimeout(glide.current);
    };
  }, [apply, zoomBy]);

  return { frameRef, viewRef, apply, zoomBy };
}
