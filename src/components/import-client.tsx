"use client";
import { fmt } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import { translateMessage } from "@/i18n/server-messages";

import { useState } from "react";
import { Camera, Download, FileUp } from "lucide-react";
import type { ImportRow } from "@/modules/interop/transfer";
import { sampleCsv } from "@/modules/interop/csv";
import { cn } from "@/lib/utils";

/** Nhập sự kiện từ ảnh (AI) hoặc file CSV/JSON: xem trước, chọn dòng, rồi mới lưu. */
export function ImportClient({ ai }: { ai: boolean }) {
  const { t, cal, locale } = useI18n();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function preview(url: string, field: string, file: File) {
    setBusy(field === "image" ? t.importer.readingImage : t.importer.readingFile);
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
      setPicked(new Set(list.flatMap((r, i) => (r.input && !r.duplicate ? [i] : []))));
      if (json.note) setMessage(json.note);
      if (!list.length) setMessage(t.importer.notFound);
    } catch (err) {
      setError((err as Error).message || t.importer.readFailed);
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    const events = rows.filter((_, i) => picked.has(i)).map((r) => r.input);
    setBusy(t.common.saving);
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
        `${fmt(t.importer.added, { n: json.created })}${json.failed.length ? fmt(t.importer.failedCount, { n: json.failed.length }) : ""}.`,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function downloadSample() {
    const url = URL.createObjectURL(
      new Blob([sampleCsv(locale === "vi")], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "kotes-mau.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const pick = (file: File | undefined, kind: "image" | "file") => {
    if (file) void preview(kind === "image" ? "/api/ai/vision" : "/api/import", kind, file);
  };
  const tile =
    "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm hover:border-accent";

  return (
    <div className="space-y-6">
      <div className={cn("grid gap-3", ai && "sm:grid-cols-2")}>
        {ai ? (
          <label className={tile}>
            <Camera className="size-6 text-kim" aria-hidden />
            <span className="font-semibold">{t.importer.photo}</span>
            <span className="text-muted">{t.importer.photoHint}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onClick={(e) => (e.currentTarget.value = "")}
              onChange={(e) => pick(e.target.files?.[0], "image")}
            />
          </label>
        ) : null}
        <label className={tile}>
          <FileUp className="size-6 text-kim" aria-hidden />
          <span className="font-semibold">{t.importer.file}</span>
          <span className="text-muted">{t.importer.fileHint}</span>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            className="sr-only"
            onClick={(e) => (e.currentTarget.value = "")}
            onChange={(e) => pick(e.target.files?.[0], "file")}
          />
        </label>
      </div>
      <button
        type="button"
        onClick={downloadSample}
        className="tap inline-flex items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        <Download className="size-4" aria-hidden />
        {t.importer.sample}
      </button>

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
                  aria-label={fmt(t.importer.pick, { title: r.title })}
                  onChange={(e) => {
                    const next = new Set(picked);
                    if (e.target.checked) next.add(i);
                    else next.delete(i);
                    setPicked(next);
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{r.title || fmt(t.importer.line, { n: r.line })}</p>
                  {r.input ? (
                    <p className="text-muted">
                      {r.input.calendar === "lunar"
                        ? cal.lunarLabeled({
                            year: r.input.year ?? 0,
                            month: r.input.month,
                            day: r.input.day,
                            isLeap: r.input.isLeapMonth,
                          })
                        : fmt(t.importer.solarDate, { day: r.input.day, month: r.input.month })}
                      {r.input.year ? fmt(t.importer.inYear, { year: r.input.year }) : ""}
                    </p>
                  ) : null}
                  {r.duplicate ? <p className="text-muted">{t.importer.duplicate}</p> : null}
                  {r.errors.map((e) => (
                    <p key={e} className={r.input ? "text-kim" : "text-son"}>
                      {translateMessage(locale, e)}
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
            className="btn-primary mt-3 rounded-lg px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {fmt(t.importer.addN, { n: picked.size })}
          </button>
        </div>
      ) : null}
    </div>
  );
}
