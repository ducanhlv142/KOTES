// Thẻ mùa lễ đầu trang Hôm nay: tranh nhỏ theo mùa, lời chào, đếm ngược tới ngày lễ chính
// và một việc gợi ý (thêm lời nhắc mua quà, tra phong tục…).

import Link from "next/link";
import type { Route } from "next";
import { holidayName, type Locale } from "@/core/i18n";
import { SEASON_HOLIDAY, type SeasonId, type SeasonNow } from "@/core/seasons";
import { getHoliday } from "@/core/holidays";
import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/format";

export const SEASON_MSG_KEY = {
  christmas: "christmas",
  "new-year": "newYear",
  tet: "tet",
  valentine: "valentine",
  women: "women",
  "trung-thu": "trungThu",
  "vu-lan": "vuLan",
  halloween: "halloween",
} as const satisfies Record<SeasonId, string>;

const pad = (n: number) => String(n).padStart(2, "0");

function ctaHref(s: SeasonNow, title: string | undefined): string {
  const iso = `${s.peak.year}-${pad(s.peak.month)}-${pad(s.peak.day)}`;
  const q = (p: Record<string, string>) => new URLSearchParams(p).toString();
  switch (s.id) {
    case "christmas":
    case "women":
      return `/events/new?${q({ date: iso, cal: "solar", kind: "other", title: title ?? "" })}`;
    case "valentine":
      return `/events/new?${q({ date: iso, cal: "solar", kind: "anniversary", title: title ?? "" })}`;
    case "new-year":
      return "/events";
    case "tet":
      return `/knowledge?${q({ q: "tết nguyên đán" })}`;
    case "trung-thu":
      return `/knowledge?${q({ q: "trung thu" })}`;
    case "vu-lan":
      return `/knowledge?${q({ q: "vu lan" })}`;
    case "halloween":
      return "/divination/tarot";
  }
}

export function SeasonBanner({
  season,
  t,
  locale,
}: {
  season: SeasonNow;
  t: Messages;
  locale: Locale;
}) {
  const m = t.seasons[SEASON_MSG_KEY[season.id]];
  const holidayKey = SEASON_HOLIDAY[season.id];
  const name = holidayName(locale, holidayKey, getHoliday(holidayKey)?.name ?? m.label);
  const d = season.daysToPeak;
  const when =
    d > 0
      ? fmt(t.seasons.soon, { n: d, name })
      : d === 0
        ? fmt(t.seasons.today, { name })
        : fmt(t.seasons.after, { n: -d, name });
  return (
    <section
      className="season-card relative mb-6 overflow-hidden rounded-2xl p-5 sm:p-6"
      aria-label={m.label}
    >
      <div className="relative z-10 max-w-[30rem] pr-24 sm:pr-40">
        <p className="text-xs font-semibold tracking-wide text-[var(--season-2)]">{when}</p>
        <h2 className="mt-1 text-xl font-bold sm:text-2xl">{m.greet}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{m.line}</p>
        <Link
          href={ctaHref(season, "ctaTitle" in m ? m.ctaTitle : undefined) as Route}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--season)] px-4 py-2 text-sm font-semibold text-black/85 shadow-[0_8px_24px_-10px_var(--season)] transition-transform hover:-translate-y-0.5"
        >
          {m.cta}
          <span aria-hidden>›</span>
        </Link>
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-32 sm:w-48" aria-hidden>
        <Scene id={season.id} />
      </div>
    </section>
  );
}

/** Tranh nhỏ góc phải thẻ. */
function Scene({ id }: { id: SeasonId }) {
  const common = {
    viewBox: "0 0 160 140",
    className: "absolute right-2 bottom-0 h-full max-h-40 w-full",
  };
  switch (id) {
    case "christmas":
      return (
        <svg {...common}>
          <circle cx="120" cy="22" r="3" fill="#ffe9a8" />
          <path d="M80 18l32 44H96l24 30H98l26 30H36l26-30H40l24-30H48z" fill="#1f9d6b" />
          <path d="M80 18l32 44H96l24 30H98l26 30H80z" fill="#178657" />
          <rect x="72" y="122" width="16" height="16" rx="2" fill="#7a4a2a" />
          <path
            d="M80 6l3 7 7 .5-5.5 4.6 1.8 7L80 21l-6.3 4.1 1.8-7L70 13.5l7-.5z"
            fill="#ffd54a"
          />
          {[
            [68, 52, "#ff5c70"],
            [92, 66, "#ffd54a"],
            [60, 86, "#9fd8ff"],
            [100, 98, "#ff5c70"],
            [76, 106, "#ffd54a"],
            [86, 82, "#ff9bd5"],
          ].map(([x, y, c], i) => (
            <circle
              key={i}
              cx={x as number}
              cy={y as number}
              r="4"
              fill={c as string}
              className="animate-pulse"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          ))}
          <rect x="112" y="112" width="26" height="22" rx="3" fill="#ff5c70" />
          <path d="M125 112v22M112 121h26" stroke="#ffd54a" strokeWidth="3" />
        </svg>
      );
    case "tet":
      return (
        <svg {...common}>
          <path
            d="M150 10C120 30 100 60 70 80S30 120 18 136"
            stroke="#5a3a22"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M108 44c-8 4-16 2-22-4M84 70c10-2 18 2 24 10"
            stroke="#5a3a22"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          {[
            [140, 18],
            [118, 36],
            [96, 52],
            [74, 74],
            [86, 40],
            [108, 80],
            [52, 94],
            [36, 112],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse
                  key={r}
                  cx="0"
                  cy="-5"
                  rx="3.6"
                  ry="5.2"
                  fill={i % 3 === 2 ? "#ffb3c7" : "#ffd54a"}
                  transform={`rotate(${r})`}
                />
              ))}
              <circle r="2.2" fill="#e0901b" />
            </g>
          ))}
          <rect x="120" y="92" width="30" height="42" rx="4" fill="#e53935" />
          <circle cx="135" cy="108" r="7" fill="none" stroke="#ffd54a" strokeWidth="2" />
        </svg>
      );
    case "valentine":
      return (
        <svg {...common}>
          <path
            d="M70 120s-34-20-42-40c-6-16 4-32 20-32 10 0 16 6 22 12 6-6 12-12 22-12 16 0 26 16 20 32-8 20-42 40-42 40z"
            fill="#ff6fae"
          />
          <path
            d="M118 84s-18-11-22-21c-3-8 2-17 11-17 5 0 8 3 11 6 3-3 6-6 11-6 9 0 14 9 11 17-4 10-22 21-22 21z"
            fill="#ffc2dc"
          />
          <path d="M20 40l120 40" stroke="#ffd54a" strokeWidth="2" />
          <path d="M138 76l8 6-10 2z" fill="#ffd54a" />
        </svg>
      );
    case "trung-thu":
      return (
        <svg {...common}>
          <circle cx="104" cy="50" r="36" fill="#fff1c9" />
          <circle cx="104" cy="50" r="36" fill="url(#moonGlow)" />
          <circle cx="92" cy="40" r="5" fill="#f2dfa8" />
          <circle cx="114" cy="62" r="7" fill="#f2dfa8" />
          <defs>
            <radialGradient id="moonGlow">
              <stop offset="0.6" stopColor="#fff1c9" stopOpacity="0" />
              <stop offset="1" stopColor="#ffb347" stopOpacity="0.5" />
            </radialGradient>
          </defs>
          <line x1="44" y1="0" x2="44" y2="54" stroke="#caa86a" />
          <path d="M28 70l16-16 16 16-16 16z" fill="#ff5a3c" />
          <path d="M44 54v32M28 70h32" stroke="#ffd166" strokeWidth="1.5" />
          <path d="M40 86v16M44 86v20M48 86v16" stroke="#e8c26a" />
        </svg>
      );
    case "vu-lan":
      return (
        <svg {...common}>
          {[-50, -25, 0, 25, 50].map((r, i) => (
            <path
              key={r}
              d="M80 118C66 98 66 72 80 50c14 22 14 48 0 68z"
              fill={i % 2 ? "#f8b6cf" : "#f48fb1"}
              transform={`rotate(${r} 80 118)`}
            />
          ))}
          <ellipse cx="80" cy="122" rx="54" ry="8" fill="#3c7a5a" />
          <circle cx="80" cy="96" r="6" fill="#ffd54a" />
        </svg>
      );
    case "new-year":
      return (
        <svg {...common} stroke="currentColor" strokeLinecap="round">
          {[
            [100, 46, 30, "#f7cf72"],
            [52, 64, 22, "#ff9bd5"],
            [128, 98, 18, "#9fd8ff"],
          ].map(([cx, cy, r, c], k) => (
            <g
              key={k}
              stroke={c as string}
              strokeWidth="2.5"
              className="animate-pulse"
              style={{ animationDelay: `${k * 0.5}s` }}
            >
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i * Math.PI) / 6;
                return (
                  <line
                    key={i}
                    x1={(cx as number) + Math.cos(a) * (r as number) * 0.35}
                    y1={(cy as number) + Math.sin(a) * (r as number) * 0.35}
                    x2={(cx as number) + Math.cos(a) * (r as number)}
                    y2={(cy as number) + Math.sin(a) * (r as number)}
                  />
                );
              })}
            </g>
          ))}
        </svg>
      );
    case "women":
      return (
        <svg {...common}>
          <path d="M80 136l-14-56M80 136l0-60M80 136l14-56" stroke="#3c7a5a" strokeWidth="3" />
          {[
            [62, 70, "#ff8fc0"],
            [80, 58, "#ff6fae"],
            [98, 70, "#e7c4ff"],
            [70, 50, "#ffb3d1"],
            [92, 48, "#ff8fc0"],
          ].map(([x, y, c], i) => (
            <circle key={i} cx={x as number} cy={y as number} r="12" fill={c as string} />
          ))}
          <path d="M60 104h40l-6 14H66z" fill="#c7a6ff" />
        </svg>
      );
    case "halloween":
      return (
        <svg {...common}>
          <ellipse cx="84" cy="100" rx="46" ry="34" fill="#ff7a1a" />
          <path
            d="M60 70c-8 10-8 50 0 62M108 70c8 10 8 50 0 62M84 66v68"
            stroke="#d65a00"
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M84 66c0-10 6-16 14-18"
            stroke="#3c7a2a"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M64 92l10-8 6 10zM104 92l-10-8-6 10zM66 114c10 8 26 8 36 0l-6 2-6-4-6 4-6-4-6 4z"
            fill="#2a1600"
          />
          <circle cx="132" cy="28" r="14" fill="#fff1c9" opacity="0.8" />
        </svg>
      );
  }
}
