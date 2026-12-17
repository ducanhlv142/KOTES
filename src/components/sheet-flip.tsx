"use client";

// Chuyển ngày trên tờ lịch như lịch bloc thật: sang ngày sau thì tờ cũ bị xé bay lên khỏi gáy,
// lùi ngày trước thì tờ mới được đặt lại lên xấp. Điện thoại vuốt trái/phải, máy tính dùng phím ←/→.
// Người dùng bật "giảm chuyển động" thì chỉ đổi tờ, không bay.

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "enter" | "next" | "prev";

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SheetFlip({
  jd,
  prevHref,
  nextHref,
  children,
}: {
  jd: number;
  prevHref: string;
  nextHref: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const last = useRef<{ jd: number; html: string } | null>(null);
  const [mode, setMode] = useState<Mode>("enter");
  const [ghost, setGhost] = useState<{ html: string; key: number } | null>(null);

  // Tờ vừa đổi: chụp lại tờ cũ để cho bay đi, rồi lưu tờ mới làm "tờ cũ" cho lần sau.
  useLayoutEffect(() => {
    const prev = last.current;
    if (prev && prev.jd !== jd) {
      const dir: Mode = jd > prev.jd ? "next" : "prev";
      setMode(dir);
      if (dir === "next" && !reducedMotion()) setGhost({ html: prev.html, key: jd });
    }
    last.current = { jd, html: sheet.current?.innerHTML ?? "" };
  }, [jd]);

  // Phím mũi tên trên máy tính (bỏ qua khi đang gõ chữ).
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        el.closest("input, textarea, select, [contenteditable]")
      )
        return;
      if (e.key === "ArrowRight") router.push(nextHref, { scroll: false });
      if (e.key === "ArrowLeft") router.push(prevHref, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, nextHref, prevHref]);

  // Vuốt ngang trên màn hình cảm ứng: tờ lịch nghiêng theo ngón tay, thả quá ngưỡng thì đổi ngày.
  const drag = useRef<{ x: number; y: number; id: number; locked: boolean | null } | null>(null);
  const setTilt = (dx: number, animate: boolean) => {
    const el = sheet.current;
    if (!el) return;
    el.style.transition = animate ? "transform 260ms cubic-bezier(.2,.8,.2,1)" : "none";
    el.style.transform = dx ? `translateX(${dx * 0.35}px) rotate(${dx * 0.012}deg)` : "";
  };

  return (
    <div
      ref={box}
      className="relative touch-pan-y"
      onPointerDown={(e) => {
        if (e.pointerType !== "touch") return;
        drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, locked: null };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (d.locked === null && Math.hypot(dx, dy) > 8)
          d.locked = Math.abs(dx) > Math.abs(dy) * 1.4;
        if (d.locked && !reducedMotion()) setTilt(dx, false);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || !d.locked) return;
        const dx = e.clientX - d.x;
        setTilt(0, true);
        if (dx < -64) router.push(nextHref, { scroll: false });
        else if (dx > 64) router.push(prevHref, { scroll: false });
      }}
      onPointerCancel={() => {
        drag.current = null;
        setTilt(0, true);
      }}
    >
      <div ref={sheet} key={jd} className={`sheet-${mode}`}>
        {children}
      </div>
      {ghost ? (
        <div
          key={ghost.key}
          aria-hidden
          inert
          className="sheet-tear pointer-events-none absolute inset-x-0 top-0 z-10"
          onAnimationEnd={() => setGhost(null)}
          dangerouslySetInnerHTML={{ __html: ghost.html }}
        />
      ) : null}
    </div>
  );
}
