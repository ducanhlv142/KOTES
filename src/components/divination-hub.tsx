"use client";
import { useI18n } from "@/i18n/client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Category, Purpose } from "@/modules/divination/types";
import type { SystemInfo } from "@/modules/divination/registry";
import { cn } from "@/lib/utils";

const chip = (on: boolean) =>
  cn(
    "shrink-0 rounded-full border px-3 py-1 text-sm whitespace-nowrap",
    on
      ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
      : "border-line text-muted hover:text-ink",
  );

/** Lọc hệ bói theo loại, mục đích và văn hóa gốc. */
const CAT_KEYS = {
  calendar: "catCalendar",
  astrology: "catAstrology",
  cards: "catCards",
  casting: "catCasting",
  numerology: "catNumerology",
  image: "catImage",
  dream: "catDream",
} as const satisfies Record<Category, string>;
const PUR_KEYS = {
  love: "purLove",
  work: "purWork",
  day: "purDay",
  self: "purSelf",
  general: "purGeneral",
} as const satisfies Record<Purpose, string>;

export function DivinationHub({ systems }: { systems: SystemInfo[] }) {
  const { t } = useI18n();
  const [cat, setCat] = useState<Category | null>(null);
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const [q, setQ] = useState("");
  const list = useMemo(
    () =>
      systems.filter(
        (s) =>
          (!cat || s.category === cat) &&
          (!purpose || s.purposes.includes(purpose)) &&
          (!q || `${s.name} ${s.nameEn} ${s.origin}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [systems, cat, purpose, q],
  );
  const cats = [...new Set(systems.map((s) => s.category))];
  return (
    <div className="space-y-4">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.divination.search}
        aria-label={t.divination.searchLabel}
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base"
      />
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label={t.divination.category}
      >
        <button type="button" className={chip(cat === null)} onClick={() => setCat(null)}>
          {t.divination.all}
        </button>
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            className={chip(cat === c)}
            aria-pressed={cat === c}
            onClick={() => setCat(cat === c ? null : c)}
          >
            {t.divination[CAT_KEYS[c]]}
          </button>
        ))}
      </div>
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label={t.divination.purpose}
      >
        {(Object.keys(PUR_KEYS) as Purpose[]).map((p) => (
          <button
            key={p}
            type="button"
            className={chip(purpose === p)}
            aria-pressed={purpose === p}
            onClick={() => setPurpose(purpose === p ? null : p)}
          >
            {t.divination[PUR_KEYS[p]]}
          </button>
        ))}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.id}>
            <Link
              href={`/divination/${s.id}`}
              className="press block h-full rounded-xl bg-surface p-4 shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgb(0_0_0/0.6)] hover:ring-1 hover:ring-accent/50"
            >
              <p className="font-bold">{s.name}</p>
              <p className="text-xs text-muted">{s.origin}</p>
              <p className="mt-2 text-sm">{s.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 ? <p className="text-sm text-muted">{t.divination.noMatch}</p> : null}
    </div>
  );
}
