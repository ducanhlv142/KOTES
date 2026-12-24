"use client";

// Danh sách lời nhắc của một sự kiện. Mỗi dòng: nhắc trước N ngày (hoặc chọn thẳng ngày trên lịch,
// hai ô tự đồng bộ theo lần xảy ra sắp tới) và giờ nhắc riêng.

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { jdToSolar, solarToJd, type SolarDate } from "@/core/lunar";
import { toIso } from "@/core/recurrence";
import { MAX_DAYS_BEFORE } from "@/modules/events/schema";
import type { ReminderRow } from "@/modules/events/form-values";
import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { DateField } from "./date-field";
import { TimeField } from "./time-field";

const MAX_ROWS = 10;
const QUICK = [0, 1, 3, 7, 14, 30] as const;

/** Mọi lời nhắc cùng một giờ và đều là mốc có sẵn thì chỉ cần hàng nút chọn. */
const isSimple = (rows: ReminderRow[]) =>
  rows.every((r) => (QUICK as readonly number[]).includes(r.daysBefore)) &&
  new Set(rows.map((r) => r.time)).size <= 1 &&
  new Set(rows.map((r) => r.daysBefore)).size === rows.length;

const input =
  "rounded-md border border-line bg-surface px-2 py-1.5 text-sm tabular-nums focus:border-accent";

export function ReminderEditor({
  rows,
  onChange,
  occurrence,
  today,
  t,
}: {
  rows: ReminderRow[];
  onChange: (rows: ReminderRow[]) => void;
  /** Lần xảy ra sắp tới (để đổi qua lại giữa "trước N ngày" và ngày cụ thể). */
  occurrence: SolarDate | null;
  today: SolarDate;
  t: Messages;
}) {
  const [custom, setCustom] = useState(() => !isSimple(rows));
  const occJd = occurrence ? solarToJd(occurrence) : null;
  const todayJd = solarToJd(today);
  const sorted = (r: ReminderRow[]) =>
    [...r].sort((a, b) => b.daysBefore - a.daysBefore || a.time.localeCompare(b.time));
  const update = (i: number, patch: Partial<ReminderRow>) =>
    onChange(sorted(rows.map((r, j) => (j === i ? { ...r, ...patch } : r))));
  const has = (n: number) => rows.some((r) => r.daysBefore === n);
  const add = (n: number) =>
    rows.length < MAX_ROWS &&
    onChange(sorted([...rows, { daysBefore: n, time: rows[0]?.time ?? "07:00" }]));
  const quickLabel = (n: number) =>
    n === 0
      ? t.form.onDay
      : n % 7 === 0 && n < 30
        ? fmt(t.form.remindWeeks, { n: n / 7 })
        : fmt(t.form.remindDays, { n });

  if (!custom) {
    const time = rows[0]?.time ?? "07:00";
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[...QUICK].reverse().map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={has(n)}
              onClick={() => (has(n) ? onChange(rows.filter((r) => r.daysBefore !== n)) : add(n))}
              className={cn(
                "rounded-full border px-3.5 py-2 text-sm transition-colors",
                has(n)
                  ? "border-accent/60 bg-accent/15 font-semibold text-accent-ink"
                  : "border-line text-muted hover:border-ink/30 hover:text-ink",
              )}
            >
              {quickLabel(n)}
            </button>
          ))}
        </div>
        {rows.length ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <span className="text-muted">{t.form.remindTime}</span>
            <TimeField
              aria-label={t.form.remindTime}
              value={time}
              onChange={(v) => onChange(rows.map((r) => ({ ...r, time: v || "07:00" })))}
              step={5}
              presets={["06:00", "07:00", "08:00", "12:00", "19:00", "20:00"]}
              required
              compact
              className="w-28"
            />
          </div>
        ) : (
          <p className="text-sm text-muted">{t.form.remindNone}</p>
        )}
        <button
          type="button"
          onClick={() => setCustom(true)}
          className="tap text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          {t.form.remindCustom}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {rows.length === 0 ? <p className="text-sm text-muted">{t.form.remindNone}</p> : null}
      <ul className="space-y-2">
        {rows.map((r, i) => {
          const dateIso = occJd !== null ? toIso(jdToSolar(occJd - r.daysBefore)) : "";
          // Ngày nhắc của lần này đã qua thì lời nhắc chỉ có tác dụng từ lần sau.
          const past = occJd !== null && occJd - r.daysBefore < todayJd;
          return (
            <li
              key={`${r.daysBefore}-${r.time}-${i}`}
              className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-2 text-sm"
            >
              <label className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={MAX_DAYS_BEFORE}
                  inputMode="numeric"
                  aria-label={t.form.remindDaysLabel}
                  className={cn(input, "w-16")}
                  value={r.daysBefore}
                  onChange={(e) => {
                    const n = Math.max(
                      0,
                      Math.min(MAX_DAYS_BEFORE, Math.trunc(Number(e.target.value) || 0)),
                    );
                    update(i, { daysBefore: n });
                  }}
                />
                <span className="text-muted">
                  {r.daysBefore === 0 ? t.form.remindOnDayShort : t.form.remindDaysBefore}
                </span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-muted">{t.form.remindOnDate}</span>
                <DateField
                  aria-label={t.form.remindDateLabel}
                  disabled={occJd === null}
                  value={dateIso}
                  max={occurrence ? toIso(occurrence) : undefined}
                  required
                  compact
                  className="w-44"
                  onChange={(v) => {
                    if (!v || occJd === null) return;
                    const [y, m, d] = v.split("-").map(Number);
                    const n = occJd - solarToJd({ year: y, month: m, day: d });
                    update(i, { daysBefore: Math.max(0, Math.min(MAX_DAYS_BEFORE, n)) });
                  }}
                />
              </div>
              {past ? <span className="text-xs text-kim">{t.form.remindPast}</span> : null}
              <div className="flex items-center gap-1.5">
                <span className="text-muted">{t.form.at}</span>
                <TimeField
                  aria-label={t.form.at}
                  value={r.time}
                  onChange={(v) => update(i, { time: v || "07:00" })}
                  step={5}
                  presets={["06:00", "07:00", "08:00", "12:00", "19:00", "20:00"]}
                  required
                  compact
                  className="w-28"
                />
              </div>
              <button
                type="button"
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
                className="ml-auto rounded-md p-1.5 text-muted hover:bg-white/5 hover:text-son"
                aria-label={t.form.remindRemove}
              >
                <X className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {QUICK.filter((n) => !has(n)).map((n) => (
          <button
            key={n}
            type="button"
            disabled={rows.length >= MAX_ROWS}
            onClick={() => add(n)}
            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-accent hover:text-accent-ink disabled:opacity-40"
          >
            <Plus className="size-3" aria-hidden />
            {quickLabel(n)}
          </button>
        ))}
        {rows.length >= MAX_ROWS ? (
          <span className="text-xs text-muted">{t.form.remindMax}</span>
        ) : null}
      </div>
      {occurrence ? null : <p className="text-xs text-muted">{t.form.remindDateHint}</p>}
    </div>
  );
}
