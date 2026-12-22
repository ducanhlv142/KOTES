"use client";

// Hiệu ứng theo mùa phủ trên trang: tuyết Giáng sinh, hoa mai hoa đào ngày Tết, tim Valentine,
// đèn lồng Trung Thu, cánh sen Vu Lan, pháo hoa năm mới, dơi Halloween.
// Nhẹ (vài chục phần tử, chỉ dùng transform), không bắt chuột, tắt khi máy bật giảm chuyển động.
// Vẽ sau khi tải trang để vị trí ngẫu nhiên không lệch giữa máy chủ và trình duyệt.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { SeasonId } from "@/core/seasons";

/** Số ngẫu nhiên lặp lại được theo hạt giống, để mỗi lần tải trang các hạt giống nhau. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const Snow = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-full"
    fill="none"
    stroke="white"
    strokeWidth="1.6"
    strokeLinecap="round"
  >
    <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2" />
  </svg>
);
const Petal = ({ color, center }: { color: string; center: string }) => (
  <svg viewBox="0 0 40 40" className="size-full">
    {[0, 72, 144, 216, 288].map((r) => (
      <ellipse
        key={r}
        cx="20"
        cy="10"
        rx="6.5"
        ry="9.5"
        fill={color}
        transform={`rotate(${r} 20 20)`}
      />
    ))}
    <circle cx="20" cy="20" r="4" fill={center} />
  </svg>
);
const Heart = ({ color }: { color: string }) => (
  <svg viewBox="0 0 24 24" className="size-full">
    <path
      d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.5 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5h2C14 6.1 15.4 5 17.4 5c3.4 0 5.5 3.5 4.1 6.8C19.5 16.4 12 21 12 21z"
      fill={color}
    />
  </svg>
);
const LotusPetal = () => (
  <svg viewBox="0 0 20 32" className="size-full">
    <path d="M10 1C3 9 2 22 10 31c8-9 7-22 0-30z" fill="#f8b6cf" />
    <path d="M10 6c-3 7-3 16 0 22" stroke="#fde3ee" strokeWidth="1.2" fill="none" />
  </svg>
);
const Lantern = ({ color }: { color: string }) => (
  <svg viewBox="0 0 40 90" className="size-full">
    <line x1="20" y1="0" x2="20" y2="22" stroke="#caa86a" strokeWidth="1.2" />
    <rect x="13" y="20" width="14" height="5" rx="1.5" fill="#d9a441" />
    <ellipse cx="20" cy="45" rx="17" ry="21" fill={color} />
    <ellipse cx="20" cy="45" rx="17" ry="21" fill="url(#lg)" />
    <path
      d="M10 30c-3 10-3 20 0 30M30 30c3 10 3 20 0 30M20 24v42"
      stroke="rgb(0 0 0 / 0.18)"
      strokeWidth="1.2"
      fill="none"
    />
    <rect x="13" y="65" width="14" height="5" rx="1.5" fill="#d9a441" />
    <path d="M17 70v14M20 70v18M23 70v14" stroke="#e8c26a" strokeWidth="1.2" />
    <defs>
      <radialGradient id="lg" cx="0.4" cy="0.4" r="0.7">
        <stop offset="0" stopColor="#fff6c8" stopOpacity="0.75" />
        <stop offset="1" stopColor="#fff6c8" stopOpacity="0" />
      </radialGradient>
    </defs>
  </svg>
);
const Bat = () => (
  <svg viewBox="0 0 64 28" className="size-full" fill="#1c1426">
    <path d="M32 9c2-4 4-5 4-5l1 4c3-1 6 0 8 2 3-3 9-5 19-4-6 3-8 7-8 12-3-3-7-3-10 0-2-3-5-4-8-2l-6 6-6-6c-3-2-6-1-8 2-3-3-7-3-10 0 0-5-2-9-8-12 10-1 16 1 19 4 2-2 5-3 8-2l1-4s2 1 4 5z" />
  </svg>
);
const Spark = ({ color }: { color: string }) => (
  <svg
    viewBox="0 0 40 40"
    className="size-full"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
  >
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return (
        <line
          key={i}
          x1={20 + Math.cos(a) * 6}
          y1={20 + Math.sin(a) * 6}
          x2={20 + Math.cos(a) * 18}
          y2={20 + Math.sin(a) * 18}
        />
      );
    })}
  </svg>
);

interface Particle {
  key: number;
  node: ReactNode;
  style: CSSProperties;
}

function falling(
  r: () => number,
  n: number,
  make: (i: number) => ReactNode,
  size: [number, number],
  dur: [number, number],
  opacity = 0.9,
) {
  return Array.from({ length: n }, (_, i): Particle => {
    const s = size[0] + r() * (size[1] - size[0]);
    return {
      key: i,
      node: make(i),
      style: {
        left: `${r() * 100}%`,
        top: 0,
        width: s,
        height: s,
        opacity: opacity * (0.55 + r() * 0.45),
        animation: `fx-fall ${dur[0] + r() * (dur[1] - dur[0])}s linear ${-r() * dur[1]}s infinite`,
        ["--drift" as string]: `${(r() - 0.5) * 160}px`,
        ["--spin" as string]: `${(r() > 0.5 ? 1 : -1) * (180 + r() * 360)}deg`,
      },
    };
  });
}

function particlesFor(season: SeasonId): Particle[] {
  const r = rng(season.length * 7919 + 17);
  switch (season) {
    case "christmas":
      return falling(r, 34, () => <Snow />, [8, 18], [11, 22], 0.85);
    case "tet":
      return falling(
        r,
        22,
        (i) =>
          i % 3 === 0 ? (
            <Petal color="#ffb3c7" center="#ff6f91" />
          ) : (
            <Petal color="#ffd54a" center="#e0901b" />
          ),
        [12, 22],
        [13, 24],
      );
    case "women":
      return falling(
        r,
        18,
        (i) => <Petal color={i % 2 ? "#ffb3d1" : "#e7c4ff"} center="#ff8fc0" />,
        [10, 18],
        [14, 24],
        0.8,
      );
    case "vu-lan":
      return falling(r, 14, () => <LotusPetal />, [12, 20], [16, 26], 0.75);
    case "valentine":
      return Array.from({ length: 16 }, (_, i) => {
        const s = 12 + r() * 16;
        return {
          key: i,
          node: <Heart color={i % 3 ? "#ff6fae" : "#ff9ec8"} />,
          style: {
            left: `${r() * 100}%`,
            bottom: -30,
            width: s,
            height: s,
            animation: `fx-rise ${12 + r() * 10}s ease-in ${-r() * 20}s infinite`,
            ["--drift" as string]: `${(r() - 0.5) * 120}px`,
            ["--o" as string]: 0.75,
          },
        };
      });
    case "new-year":
      return Array.from({ length: 9 }, (_, i) => {
        const s = 40 + r() * 60;
        return {
          key: i,
          node: <Spark color={["#f7cf72", "#ff9bd5", "#9fd8ff", "#b4a6ff"][i % 4]} />,
          style: {
            left: `${5 + r() * 90}%`,
            top: `${4 + r() * 45}%`,
            width: s,
            height: s,
            animation: `fx-twinkle ${2.6 + r() * 2.4}s ease-out ${-r() * 5}s infinite`,
          },
        };
      });
    case "trung-thu":
      return [
        { left: "4%", h: 92, c: "#ff5a3c", d: 6.5 },
        { left: "11%", h: 70, c: "#ffb347", d: 5.2 },
        { left: "86%", h: 84, c: "#ff7a45", d: 6 },
        { left: "93%", h: 62, c: "#ffd166", d: 4.8 },
      ].map((l, i) => ({
        key: i,
        node: <Lantern color={l.c} />,
        style: {
          left: l.left,
          top: -6,
          width: l.h * 0.45,
          height: l.h,
          opacity: 0.85,
          transformOrigin: "50% 0",
          animation: `fx-sway ${l.d}s ease-in-out ${-i * 1.3}s infinite`,
          filter: `drop-shadow(0 0 14px ${l.c}66)`,
        },
      }));
    case "halloween":
      return Array.from({ length: 5 }, (_, i) => ({
        key: i,
        node: <Bat />,
        style: {
          left: 0,
          top: `${8 + r() * 40}%`,
          width: 34 + r() * 24,
          height: 16 + r() * 10,
          opacity: 0.7,
          animation: `fx-fly ${16 + r() * 12}s linear ${-r() * 25}s infinite`,
        },
      }));
  }
}

export function SeasonLayer({ season }: { season: SeasonId | null }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  if (!season || !mounted) return null;
  return (
    <div className="season-fx" aria-hidden>
      {particlesFor(season).map((p) => (
        <div key={p.key} style={p.style}>
          {p.node}
        </div>
      ))}
    </div>
  );
}
