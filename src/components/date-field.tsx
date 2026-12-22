"use client";

// Ô chọn ngày của KOTES: gõ tay được ("14/02/2002") hoặc bấm biểu tượng lịch để chọn.
// Lịch hiện cả ngày âm dưới mỗi ngày (mùng 1, Rằm tô vàng), có bảng chọn năm để nhảy nhanh
// về năm sinh, dùng được bằng bàn phím (mũi tên, PageUp/PageDown, Enter, Esc).
// Giá trị gửi đi luôn là ISO "YYYY-MM-DD" (ô ẩn mang `name`).

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { daysInSolarMonth, jdToSolar, solarToJd, solarToLunar, type SolarDate } from "@/core/lunar";
import { holidaysBetween } from "@/core/holidays";
import { HTML_LANG, holidayName } from "@/core/i18n";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { datePattern, formatDateInput, parseDateInput } from "@/lib/date-input";
import { cn } from "@/lib/utils";
import { Popover, usePopover } from "./popover";

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (d: SolarDate) => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
const fromIso = (s: string): SolarDate | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? { year: +m[1], month: +m[2], day: +m[3] } : null;
};
const todayIso = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};
/** 0 = Chủ nhật */
const weekday = (d: SolarDate) => (solarToJd(d) + 1) % 7;

export interface DateFieldProps {
  name?: string;
  id?: string;
  value?: string;
  defaultValue?: string;
  onChange?(iso: string): void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  /** Ẩn dòng ngày âm và thứ bên phải ô (ô nhỏ trong hàng). */
  compact?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}

export function DateField({
  name,
  id,
  value,
  defaultValue = "",
  onChange,
  min = "1900-01-01",
  max = "2100-12-31",
  required,
  disabled,
  compact,
  className,
  ...aria
}: DateFieldProps) {
  const { t, locale, cal } = useI18n();
  const p = t.picker;
  const [inner, setInner] = useState(defaultValue);
  const iso = value ?? inner;
  const [text, setText] = useState(() => formatDateInput(iso, locale));
  const [error, setError] = useState<string | null>(null);
  const { open, setOpen, anchor, panel } = usePopover();
  const autoId = useId();
  const inputId = id ?? autoId;
  const errId = `${inputId}-err`;

  // Giá trị đổi từ bên ngoài (form cha) thì cập nhật chữ trong ô.
  const last = useRef(iso);
  useEffect(() => {
    if (iso !== last.current) {
      last.current = iso;
      setText(formatDateInput(iso, locale));
    }
  }, [iso, locale]);

  const commit = (next: string) => {
    last.current = next;
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const check = (raw: string): string | null | undefined => {
    if (!raw.trim()) return null;
    const parsed = parseDateInput(raw, locale);
    if (!parsed) return undefined;
    if (parsed < min || parsed > max) return undefined;
    return parsed;
  };

  const onType = (raw: string) => {
    setText(raw);
    const r = check(raw);
    if (r === undefined) return; // đang gõ dở
    setError(null);
    commit(r ?? "");
  };

  const onBlur = () => {
    const r = check(text);
    if (r === undefined) {
      const parsed = parseDateInput(text, locale);
      setError(
        parsed
          ? fmt(p.outOfRange, {
              min: formatDateInput(min, locale),
              max: formatDateInput(max, locale),
            })
          : fmt(p.invalidDate, { pattern: datePattern(locale) }),
      );
      return;
    }
    setError(null);
    setText(formatDateInput(r ?? "", locale));
  };

  const d = fromIso(iso);
  const lunarOf = d ? solarToLunar(d) : null;
  // Gợi ý ngắn cạnh ô: "T5 · 3/1 âm" (đủ chỗ cho ngày gõ trong ô nửa cột).
  const hint =
    d && lunarOf && !compact
      ? `${cal.weekdayShort[(weekday(d) + 6) % 7]} · ${lunarOf.day}/${lunarOf.month}${lunarOf.isLeap ? "N" : ""} ${p.lunar}`
      : "";

  return (
    <div ref={anchor} className={cn("relative", className)}>
      <div
        className={cn(
          "flex items-center rounded-md border bg-surface transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25",
          error ? "border-son" : "border-line",
          disabled && "opacity-50",
        )}
      >
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          placeholder={datePattern(locale)}
          disabled={disabled}
          required={required}
          onChange={(e) => onType(e.target.value)}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && e.altKey) setOpen(true);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(error && errId, aria["aria-describedby"]) || undefined}
          aria-label={aria["aria-label"]}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums outline-none placeholder:text-muted/60 focus-visible:outline-none"
        />
        {hint ? (
          <span className="hidden shrink-0 pr-1 text-xs text-kim/80 sm:block">{hint}</span>
        ) : null}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(!open)}
          aria-label={p.openCalendar}
          aria-expanded={open}
          className="grid size-9 shrink-0 place-items-center rounded-md text-muted transition-colors hover:text-accent-ink"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-[18px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {name ? <input type="hidden" name={name} value={iso} /> : null}
      {error ? (
        <p id={errId} className="mt-1 text-xs text-son">
          {error}
        </p>
      ) : null}
      <Popover
        open={open}
        panel={panel}
        anchor={anchor}
        label={p.chooseDate}
        onClose={() => setOpen(false)}
        width={332}
      >
        <Calendar
          value={iso}
          min={min}
          max={max}
          required={required}
          onPick={(v) => {
            commit(v);
            setText(formatDateInput(v, locale));
            setError(null);
            setOpen(false);
            document.getElementById(inputId)?.focus();
          }}
        />
      </Popover>
    </div>
  );
}

function Calendar({
  value,
  min,
  max,
  required,
  onPick,
}: {
  value: string;
  min: string;
  max: string;
  required?: boolean;
  onPick(iso: string): void;
}) {
  const { t, cal, locale } = useI18n();
  const p = t.picker;
  const today = todayIso();
  const start = fromIso(value) ?? fromIso(today < min ? min : today > max ? max : today)!;
  const [focus, setFocus] = useState<SolarDate>(start);
  const [mode, setMode] = useState<"days" | "years" | "months">("days");
  const [yearPage, setYearPage] = useState(Math.floor((start.year - 1900) / 12));
  const grid = useRef<HTMLDivElement>(null);
  const minD = fromIso(min)!;
  const maxD = fromIso(max)!;

  const cells = useMemo(() => {
    const first = { year: focus.year, month: focus.month, day: 1 };
    const lead = (weekday(first) + 6) % 7; // tuần bắt đầu thứ Hai
    const jd0 = solarToJd(first) - lead;
    return Array.from({ length: 42 }, (_, i) => {
      const s = jdToSolar(jd0 + i);
      return { s, iso: toIso(s), lunar: solarToLunar(s), inMonth: s.month === focus.month };
    });
  }, [focus.year, focus.month]);

  // Ngày lễ đang bật mặc định (Valentine, Quốc khánh…) trong 6 tuần đang xem, trừ mùng 1/Rằm.
  const holidays = useMemo(() => {
    const map = new Map<string, { name: string; category: string }[]>();
    for (const h of holidaysBetween(cells[0].s, cells[41].s)) {
      if (h.holiday.category === "monthly") continue;
      const list = map.get(h.iso) ?? [];
      list.push({
        name: holidayName(locale, h.holiday.key, h.holiday.name),
        category: h.holiday.category,
      });
      map.set(h.iso, list);
    }
    return map;
  }, [cells, locale]);

  // Đưa con trỏ bàn phím vào ngày đang chọn mỗi khi đổi.
  const focusIso = toIso(focus);
  useEffect(() => {
    if (mode === "days")
      grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusIso}"]`)?.focus();
  }, [focusIso, mode]);

  const clamp = (s: SolarDate) => {
    const i = toIso(s);
    return i < min ? minD : i > max ? maxD : s;
  };
  const moveDays = (n: number) => setFocus(clamp(jdToSolar(solarToJd(focus) + n)));
  const moveMonths = (n: number) => {
    const total = focus.year * 12 + focus.month - 1 + n;
    const y = Math.floor(total / 12);
    const m = (total % 12) + 1;
    setFocus(clamp({ year: y, month: m, day: Math.min(focus.day, daysInSolarMonth(y, m)) }));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const k: Record<string, () => void> = {
      ArrowLeft: () => moveDays(-1),
      ArrowRight: () => moveDays(1),
      ArrowUp: () => moveDays(-7),
      ArrowDown: () => moveDays(7),
      PageUp: () => moveMonths(e.shiftKey ? -12 : -1),
      PageDown: () => moveMonths(e.shiftKey ? 12 : 1),
      Home: () => moveDays(-((weekday(focus) + 6) % 7)),
      End: () => moveDays(6 - ((weekday(focus) + 6) % 7)),
    };
    if (k[e.key]) {
      e.preventDefault();
      k[e.key]();
    }
  };

  const navBtn =
    "grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-30";
  const chevron = (dir: "l" | "r") => (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path
        d={dir === "l" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const monthFmt = useMemo(
    () => new Intl.DateTimeFormat(HTML_LANG[locale], { month: "long", timeZone: "UTC" }),
    [locale],
  );
  const monthName = (m: number) => {
    const n = monthFmt.format(new Date(Date.UTC(2000, m - 1, 1)));
    return n.charAt(0).toUpperCase() + n.slice(1);
  };

  const sel = fromIso(value);
  const selLunar = sel ? solarToLunar(sel) : null;

  return (
    <div className="select-none">
      <div className="mb-2 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setMode(mode === "days" ? "years" : "days")}
          aria-label={p.pickYear}
          className="mr-auto flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition-colors hover:bg-surface-2"
        >
          {mode === "days"
            ? cal.monthTitle(focus.year, focus.month)
            : mode === "months"
              ? focus.year
              : `${1900 + yearPage * 12}–${1900 + yearPage * 12 + 11}`}
          <svg
            viewBox="0 0 24 24"
            className={cn(
              "size-4 text-muted transition-transform",
              mode !== "days" && "rotate-180",
            )}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {mode === "days" ? (
          <>
            <button
              type="button"
              className={navBtn}
              onClick={() => moveMonths(-1)}
              aria-label={p.prevMonth}
              disabled={toIso({ ...focus, day: 1 }) <= min}
            >
              {chevron("l")}
            </button>
            <button
              type="button"
              className={navBtn}
              onClick={() => moveMonths(1)}
              aria-label={p.nextMonth}
              disabled={toIso({ ...focus, day: daysInSolarMonth(focus.year, focus.month) }) >= max}
            >
              {chevron("r")}
            </button>
          </>
        ) : mode === "years" ? (
          <>
            <button
              type="button"
              className={navBtn}
              onClick={() => setYearPage(yearPage - 1)}
              aria-label={p.prevYears}
              disabled={1900 + yearPage * 12 <= minD.year}
            >
              {chevron("l")}
            </button>
            <button
              type="button"
              className={navBtn}
              onClick={() => setYearPage(yearPage + 1)}
              aria-label={p.nextYears}
              disabled={1900 + yearPage * 12 + 11 >= maxD.year}
            >
              {chevron("r")}
            </button>
          </>
        ) : null}
      </div>

      {mode === "years" ? (
        <div className="grid grid-cols-4 gap-1.5" role="listbox" aria-label={p.pickYear}>
          {Array.from({ length: 12 }, (_, i) => 1900 + yearPage * 12 + i).map((y) => (
            <button
              key={y}
              type="button"
              role="option"
              aria-selected={y === focus.year}
              disabled={y < minD.year || y > maxD.year}
              onClick={() => {
                setFocus(
                  clamp({
                    year: y,
                    month: focus.month,
                    day: Math.min(focus.day, daysInSolarMonth(y, focus.month)),
                  }),
                );
                setMode("months");
              }}
              className={cn(
                "rounded-lg py-2.5 text-sm tabular-nums transition-colors disabled:opacity-25",
                y === focus.year ? "bg-accent font-semibold text-white" : "hover:bg-surface-2",
                y === new Date().getFullYear() && y !== focus.year && "ring-1 ring-accent/60",
              )}
            >
              {y}
            </button>
          ))}
        </div>
      ) : mode === "months" ? (
        <div className="grid grid-cols-3 gap-1.5" role="listbox" aria-label={p.pickMonth}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const out =
              toIso({ year: focus.year, month: m, day: daysInSolarMonth(focus.year, m) }) < min ||
              toIso({ year: focus.year, month: m, day: 1 }) > max;
            return (
              <button
                key={m}
                type="button"
                role="option"
                aria-selected={m === focus.month}
                disabled={out}
                onClick={() => {
                  setFocus(
                    clamp({
                      year: focus.year,
                      month: m,
                      day: Math.min(focus.day, daysInSolarMonth(focus.year, m)),
                    }),
                  );
                  setMode("days");
                }}
                className={cn(
                  "rounded-lg py-3 text-sm transition-colors disabled:opacity-25",
                  m === focus.month ? "bg-accent font-semibold text-white" : "hover:bg-surface-2",
                )}
              >
                {monthName(m)}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          <div
            className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-muted"
            aria-hidden
          >
            {cal.weekdayShort.map((w, i) => (
              <span key={w} className={cn("py-1", i === 6 && "text-son/80")}>
                {w}
              </span>
            ))}
          </div>
          <div
            ref={grid}
            role="grid"
            aria-label={cal.monthTitle(focus.year, focus.month)}
            onKeyDown={onKey}
            className="grid grid-cols-7 gap-0.5"
          >
            {cells.map(({ s, iso, lunar, inMonth }) => {
              const selected = iso === value;
              const isToday = iso === today;
              const out = iso < min || iso > max;
              const sunday = weekday(s) === 0;
              const special = lunar.day === 1 || lunar.day === 15;
              const hol = holidays.get(iso);
              return (
                <button
                  key={iso}
                  type="button"
                  data-iso={iso}
                  tabIndex={iso === focusIso ? 0 : -1}
                  disabled={out}
                  aria-pressed={selected}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`${cal.weekdays[weekday(s)]}, ${cal.solar(s)}, ${p.lunar} ${cal.lunar(lunar)}${hol ? `, ${hol.map((x) => x.name).join(", ")}` : ""}`}
                  title={hol?.map((x) => x.name).join(", ")}
                  onClick={() => onPick(iso)}
                  onFocus={() => iso !== focusIso && setFocus(s)}
                  className={cn(
                    "relative flex h-11 flex-col items-center justify-center rounded-lg leading-none transition-colors outline-none disabled:opacity-20",
                    "focus-visible:ring-2 focus-visible:ring-accent",
                    selected
                      ? "bg-accent text-white shadow-[0_0_18px_-4px_var(--accent)]"
                      : "hover:bg-surface-2",
                    !inMonth && !selected && "opacity-35",
                    isToday && !selected && "ring-1 ring-accent/70",
                  )}
                >
                  <span
                    className={cn(
                      "text-[15px] tabular-nums",
                      !selected &&
                        (sunday || hol?.some((x) => x.category === "public")) &&
                        "text-son",
                      selected && "font-semibold",
                    )}
                  >
                    {s.day}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 text-[10px] tabular-nums",
                      selected
                        ? "text-white/80"
                        : special
                          ? "font-semibold text-kim"
                          : "text-muted/70",
                    )}
                  >
                    {lunar.day === 1
                      ? `${lunar.day}/${lunar.month}${lunar.isLeap ? "*" : ""}`
                      : lunar.day}
                  </span>
                  {hol ? (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-1 right-1.5 size-1.5 rounded-full",
                        selected
                          ? "bg-white"
                          : hol.some((x) => x.category === "public")
                            ? "bg-son"
                            : hol.some((x) => x.category === "popular")
                              ? "bg-pink-400"
                              : "bg-kim",
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </>
      )}

      {sel && selLunar ? (
        <p className="mt-3 border-t border-line pt-2.5 text-xs text-kim/90">
          {cal.weekdays[weekday(sel)]}, {cal.lunarLabeled(selLunar)}
          {holidays.get(value)?.length ? (
            <span className="block font-medium text-pink-300">
              {holidays
                .get(value)!
                .map((x) => x.name)
                .join(" · ")}
            </span>
          ) : null}
        </p>
      ) : null}
      <div
        className={cn(
          "flex items-center justify-end gap-1 text-sm",
          sel ? "mt-1.5" : "mt-3 border-t border-line pt-2.5",
        )}
      >
        {!required && value ? (
          <button
            type="button"
            onClick={() => onPick("")}
            className="rounded-md px-2.5 py-1 whitespace-nowrap text-muted hover:text-ink"
          >
            {p.clear}
          </button>
        ) : null}
        {today >= min && today <= max ? (
          <button
            type="button"
            onClick={() => onPick(today)}
            className="rounded-md px-2.5 py-1 font-medium whitespace-nowrap text-accent-ink hover:bg-surface-2"
          >
            {p.today}
          </button>
        ) : null}
      </div>
    </div>
  );
}
