"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CATEGORY_LABELS,
  PURPOSE_LABELS,
  type Category,
  type Purpose,
} from "@/modules/divination/types";
import type { SystemInfo } from "@/modules/divination/registry";
import { cn } from "@/lib/utils";

const chip = (on: boolean) =>
  cn(
    "shrink-0 rounded-full border px-3 py-1 text-sm whitespace-nowrap",
    on ? "border-son bg-son-soft font-semibold text-son" : "border-line text-muted hover:text-ink",
  );

/** Lọc hệ bói theo loại, mục đích và văn hóa gốc. */
export function DivinationHub({ systems }: { systems: SystemInfo[] }) {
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
        placeholder="Tìm theo tên hoặc văn hóa: Nhật, Ấn Độ, Maya…"
        aria-label="Tìm hệ"
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base"
      />
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label="Loại"
      >
        <button type="button" className={chip(cat === null)} onClick={() => setCat(null)}>
          Tất cả
        </button>
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            className={chip(cat === c)}
            aria-pressed={cat === c}
            onClick={() => setCat(cat === c ? null : c)}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        role="group"
        aria-label="Mục đích"
      >
        {(Object.keys(PURPOSE_LABELS) as Purpose[]).map((p) => (
          <button
            key={p}
            type="button"
            className={chip(purpose === p)}
            aria-pressed={purpose === p}
            onClick={() => setPurpose(purpose === p ? null : p)}
          >
            {PURPOSE_LABELS[p]}
          </button>
        ))}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((s) => (
          <li key={s.id}>
            <Link
              href={`/divination/${s.id}`}
              className="block h-full rounded-xl bg-surface p-4 hover:ring-1 hover:ring-son"
            >
              <p className="font-bold">{s.name}</p>
              <p className="text-xs text-muted">{s.origin}</p>
              <p className="mt-2 text-sm">{s.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 ? <p className="text-sm text-muted">Không có hệ nào khớp.</p> : null}
    </div>
  );
}
