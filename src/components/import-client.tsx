"use client";

import { useState } from "react";
import { Camera, FileUp } from "lucide-react";
import type { ImportRow } from "@/modules/interop/transfer";
import { formatLunar } from "@/lib/vi";
import { cn } from "@/lib/utils";

/** Nhập sự kiện từ ảnh (AI) hoặc file CSV/JSON: xem trước, chọn dòng, rồi mới lưu. */
export function ImportClient({ ai }: { ai: boolean }) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function preview(url: string, field: string, file: File) {
    setBusy(field === "image" ? "Đang đọc ảnh…" : "Đang đọc file…");
    setError(null);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append(field, file);
      const res = await fetch(url, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const list = json.rows as ImportRow[];
      setRows(list);
      setPicked(new Set(list.flatMap((r, i) => (r.input ? [i] : []))));
      if (json.note) setMessage(json.note);
      if (!list.length) setMessage("Không tìm thấy sự kiện nào.");
    } catch (err) {
      setError((err as Error).message || "Không đọc được.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    const events = rows.filter((_, i) => picked.has(i)).map((r) => r.input);
    setBusy("Đang lưu…");
    try {
      const res = await fetch("/api/events/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRows([]);
      setMessage(
        `Đã thêm ${json.created} sự kiện${json.failed.length ? `, ${json.failed.length} cái lỗi` : ""}.`,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const pick = (file: File | undefined, kind: "image" | "file") => {
    if (file) void preview(kind === "image" ? "/api/ai/vision" : "/api/import", kind, file);
  };
  const tile =
    "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm hover:border-son";

  return (
    <div className="space-y-6">
      <div className={cn("grid gap-3", ai && "sm:grid-cols-2")}>
        {ai ? (
          <label className={tile}>
            <Camera className="size-6 text-kim" aria-hidden />
            <span className="font-semibold">Chụp hoặc chọn ảnh</span>
            <span className="text-muted">Sổ ghi ngày giỗ, tờ lịch, thiệp… AI đọc giúp</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              capture="environment"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0], "image")}
            />
          </label>
        ) : null}
        <label className={tile}>
          <FileUp className="size-6 text-kim" aria-hidden />
          <span className="font-semibold">Chọn file CSV hoặc JSON</span>
          <span className="text-muted">
            Cột: title, kind, calendar, day, month, year, isLeapMonth, recurrence, note
          </span>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0], "file")}
          />
        </label>
      </div>

      {busy ? (
        <p className="text-sm text-muted" role="status">
          {busy}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-son" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-muted" role="status">
          {message}
        </p>
      ) : null}

      {rows.length ? (
        <div className="rounded-xl bg-surface p-4">
          <ul className="divide-y divide-line">
            {rows.map((r, i) => (
              <li key={i} className="flex items-start gap-3 py-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  disabled={!r.input}
                  checked={picked.has(i)}
                  aria-label={`Chọn ${r.title}`}
                  onChange={(e) => {
                    const next = new Set(picked);
                    if (e.target.checked) next.add(i);
                    else next.delete(i);
                    setPicked(next);
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title || `Dòng ${r.line}`}</p>
                  {r.input ? (
                    <p className="text-muted">
                      {r.input.calendar === "lunar"
                        ? `${formatLunar({ year: r.input.year ?? 0, month: r.input.month, day: r.input.day, isLeap: r.input.isLeapMonth })} âm lịch`
                        : `${r.input.day}/${r.input.month} dương lịch`}
                      {r.input.year ? `, năm ${r.input.year}` : ""}
                    </p>
                  ) : null}
                  {r.errors.map((e) => (
                    <p key={e} className={r.input ? "text-kim" : "text-son"}>
                      {e}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={save}
            disabled={!picked.size || Boolean(busy)}
            className="mt-3 rounded-lg bg-son px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Thêm {picked.size} sự kiện
          </button>
        </div>
      ) : null}
    </div>
  );
}
