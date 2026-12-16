"use client";

import { useState, useSyncExternalStore } from "react";
import {
  getDayInfo,
  leapMonthOfYear,
  lunarMonthLength,
  lunarToSolar,
  MAX_YEAR,
  MIN_YEAR,
  solarToJd,
  type SolarDate,
} from "@/core/lunar";
import { fromIso, toIso } from "@/core/recurrence";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";

const field = "rounded-md border border-line bg-surface px-3 py-2 text-base";

function today(): SolarDate {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

const noop = () => () => {};

/** Chỉ render trên trình duyệt: ngày mặc định là "hôm nay" của máy người dùng, không phải lúc build. */
export function ConvertTool() {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  return isClient ? <ConvertToolInner /> : <div className="h-64" aria-busy="true" />;
}

function ConvertToolInner() {
  const [mode, setMode] = useState<"toLunar" | "toSolar">("toLunar");
  const { t } = useI18n();
  return (
    <div>
      <div className="mb-5 inline-flex rounded-lg bg-surface p-1" role="tablist">
        {(
          [
            ["toLunar", t.convert.toLunar],
            ["toSolar", t.convert.toSolar],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-semibold",
              mode === m ? "bg-paper text-ink" : "text-muted",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "toLunar" ? <SolarToLunar /> : <LunarToSolar />}
    </div>
  );
}

function SolarToLunar() {
  const [iso, setIso] = useState(() => toIso(today()));
  const { t, cal } = useI18n();
  let result: React.ReactNode = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const d = fromIso(iso);
    if (d.year >= MIN_YEAR && d.year <= MAX_YEAR) {
      const info = getDayInfo(d);
      result = (
        <Result
          big={cal.lunar(info.lunar)}
          lines={[
            fmt(t.convert.line1, {
              year: cal.canChi(info.yearCanChi),
              zodiac: cal.zodiac(info.yearCanChi.chi),
              month: cal.canChi(info.monthCanChi),
              day: cal.canChi(info.dayCanChi),
            }),
            fmt(t.convert.line2, {
              weekday: cal.weekdays[info.weekday],
              term: cal.solarTerm(info.solarTerm),
            }),
          ]}
        />
      );
    } else
      result = (
        <p className="text-sm text-son">
          {fmt(t.convert.rangeOnly, { min: MIN_YEAR, max: MAX_YEAR })}
        </p>
      );
  }
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.convert.solarDate}</span>
        <input
          type="date"
          className={field}
          value={iso}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => setIso(e.target.value)}
        />
      </label>
      {result}
    </div>
  );
}

function LunarToSolar() {
  const [y, setY] = useState(() => today().year);
  const { t, cal } = useI18n();
  const [m, setM] = useState(1);
  const [d, setD] = useState(1);
  const [leap, setLeap] = useState(false);

  const validYear = y >= MIN_YEAR && y <= MAX_YEAR;
  const leapMonth = validYear ? leapMonthOfYear(y) : null;
  const isLeap = leap && leapMonth === m;
  const len = validYear ? lunarMonthLength(y, m, isLeap) : null;
  const solar = validYear ? lunarToSolar({ year: y, month: m, day: d, isLeap }) : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[5rem_1fr_6rem] gap-2">
        <select
          aria-label={t.convert.lunarDay}
          className={field}
          value={d}
          onChange={(e) => setD(Number(e.target.value))}
        >
          {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label={t.convert.lunarMonth}
          className={field}
          value={m}
          onChange={(e) => setM(Number(e.target.value))}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {cal.lunarMonth(n)}
            </option>
          ))}
        </select>
        <input
          aria-label={t.convert.lunarYear}
          inputMode="numeric"
          className={field}
          value={y || ""}
          onChange={(e) => setY(Number(e.target.value.replace(/\D/g, "").slice(0, 4)))}
        />
      </div>
      {leapMonth ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={leap}
            disabled={leapMonth !== m}
            onChange={(e) => setLeap(e.target.checked)}
          />
          {fmt(t.convert.leap, { year: y, month: cal.lunarMonth(leapMonth) })}
        </label>
      ) : null}
      {!validYear ? (
        <p className="text-sm text-son">
          {fmt(t.convert.enterRange, { min: MIN_YEAR, max: MAX_YEAR })}
        </p>
      ) : solar ? (
        <Result
          big={`${cal.weekdays[(solarToJd(solar) + 1) % 7]}, ${cal.solar(solar)}`}
          lines={[
            fmt(t.convert.monthLength, { month: cal.lunarMonth(m, isLeap), year: y, n: len ?? 0 }),
          ]}
        />
      ) : (
        <p className="text-sm text-son">
          {fmt(t.convert.noSuchDay, { month: cal.lunarMonth(m, isLeap), year: y, n: len ?? 0, d })}
        </p>
      )}
    </div>
  );
}

function Result({ big, lines }: { big: string; lines: string[] }) {
  return (
    <div className="rounded-xl bg-surface p-5" aria-live="polite">
      <p className="text-2xl font-extrabold first-letter:uppercase">{big}</p>
      {lines.map((l) => (
        <p key={l} className="mt-1 text-sm text-muted">
          {l}
        </p>
      ))}
    </div>
  );
}
