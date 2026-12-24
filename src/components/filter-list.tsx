"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { fold } from "@/lib/fold";

/** Danh sách có ô tìm (không cần gõ dấu) và nút lọc theo loại; ít mục thì chỉ hiện danh sách. */
export function FilterList({
  items,
  kinds,
  minItems = 8,
  labels,
}: {
  items: { key: string; text: string; kind: string; node: React.ReactNode }[];
  kinds: { value: string; label: string }[];
  minItems?: number;
  labels: { search: string; all: string; empty: string };
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const needle = fold(q);
  const shown = items.filter(
    (i) => (!kind || i.kind === kind) && (!needle || fold(i.text).includes(needle)),
  );
  return (
    <>
      {items.length >= minItems ? (
        <div className="mb-4 space-y-3">
          <label className="relative block">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={labels.search}
              aria-label={labels.search}
              className="w-full rounded-lg border border-line bg-surface py-2.5 pr-3 pl-9 text-base"
            />
          </label>
          {kinds.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {[{ value: null, label: labels.all }, ...kinds].map((k) => (
                <button
                  key={k.value ?? ""}
                  type="button"
                  aria-pressed={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm",
                    kind === k.value
                      ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
                      : "border-line text-muted hover:text-ink",
                  )}
                >
                  {k.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {shown.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {shown.map((i) => (
            <li key={i.key}>{i.node}</li>
          ))}
        </ul>
      ) : (
        <p role="status" className="rounded-xl bg-surface p-6 text-center text-sm text-muted">
          {labels.empty}
        </p>
      )}
    </>
  );
}
