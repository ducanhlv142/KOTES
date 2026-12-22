"use client";

// Ô chọn giờ của KOTES: gõ tay ("22:30", "2230", "10:30 pm") hoặc bấm biểu tượng đồng hồ để
// chọn giờ và phút trong hai cột cuộn. Ô giờ sinh có thêm bảng 12 canh giờ (Tý, Sửu…) cho người
// chỉ nhớ giờ âm lịch. Giá trị gửi đi luôn là "HH:MM" 24 giờ.

import { useEffect, useId, useRef, useState } from "react";
import { CHI } from "@/core/lunar";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { chiOfHour, parseTimeInput } from "@/lib/date-input";
import { cn } from "@/lib/utils";
import { Popover, usePopover } from "./popover";

const pad = (n: number) => String(n).padStart(2, "0");

export interface TimeFieldProps {
  name?: string;
  id?: string;
  value?: string;
  defaultValue?: string;
  onChange?(hhmm: string): void;
  /** Bước phút trong cột phút (gõ tay vẫn được phút bất kỳ). */
  step?: number;
  /** Hiện bảng 12 canh giờ và tên canh giờ cạnh ô (giờ sinh). */
  chi?: boolean;
  /** Giờ hay dùng, hiện thành nút bấm nhanh (giờ nhắc). */
  presets?: string[];
  required?: boolean;
  disabled?: boolean;
  /** Ô hẹp trong một hàng: bỏ chữ gợi ý. */
  compact?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function TimeField({
  name,
  id,
  value,
  defaultValue = "",
  onChange,
  step = 1,
  chi,
  presets,
  required,
  disabled,
  compact,
  className,
  ...aria
}: TimeFieldProps) {
  const { t, cal } = useI18n();
  const p = t.picker;
  const [inner, setInner] = useState(defaultValue);
  const hhmm = value ?? inner;
  const [text, setText] = useState(hhmm);
  const [error, setError] = useState(false);
  const { open, setOpen, anchor, panel } = usePopover();
  const autoId = useId();
  const inputId = id ?? autoId;

  const last = useRef(hhmm);
  useEffect(() => {
    if (hhmm !== last.current) {
      last.current = hhmm;
      setText(hhmm);
    }
  }, [hhmm]);

  const commit = (next: string) => {
    last.current = next;
    if (value === undefined) setInner(next);
    onChange?.(next);
    setText(next);
    setError(false);
  };

  const chiName = (h: number) => cal.chi(CHI[chiOfHour(h)]);
  const hour = hhmm ? Number(hhmm.slice(0, 2)) : null;
  const hint = chi && hour !== null && !compact ? fmt(p.chiHour, { chi: chiName(hour) }) : "";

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
          placeholder="hh:mm"
          disabled={disabled}
          required={required}
          aria-label={aria["aria-label"]}
          aria-invalid={error || undefined}
          onChange={(e) => {
            setText(e.target.value);
            const r = parseTimeInput(e.target.value);
            if (r) {
              last.current = r;
              if (value === undefined) setInner(r);
              onChange?.(r);
              setError(false);
            } else if (!e.target.value.trim() && !required) {
              last.current = "";
              if (value === undefined) setInner("");
              onChange?.("");
            }
          }}
          onBlur={() => {
            if (!text.trim()) return setError(false);
            const r = parseTimeInput(text);
            if (r) setText(r);
            setError(!r);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && e.altKey) setOpen(true);
          }}
          className={cn(
            "w-full min-w-0 bg-transparent py-2 text-base tabular-nums outline-none placeholder:text-muted/60 focus-visible:outline-none",
            compact ? "px-2" : "px-3",
          )}
        />
        {hint ? (
          <span className="hidden shrink-0 pr-1 text-xs text-kim/80 sm:block">{hint}</span>
        ) : null}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen(!open)}
          aria-label={p.openClock}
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
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {name ? <input type="hidden" name={name} value={hhmm} /> : null}
      {error ? <p className="mt-1 text-xs text-son">{p.invalidTime}</p> : null}
      <Popover
        open={open}
        panel={panel}
        anchor={anchor}
        label={p.chooseTime}
        onClose={() => setOpen(false)}
        width={chi ? 368 : 248}
      >
        <Clock
          value={hhmm}
          step={step}
          chi={chi}
          presets={presets}
          required={required}
          onPick={(v, close) => {
            commit(v);
            if (close) {
              setOpen(false);
              document.getElementById(inputId)?.focus();
            }
          }}
          onDone={() => setOpen(false)}
        />
      </Popover>
    </div>
  );
}

function Clock({
  value,
  step,
  chi,
  presets,
  required,
  onPick,
  onDone,
}: {
  value: string;
  step: number;
  chi?: boolean;
  presets?: string[];
  required?: boolean;
  onPick(v: string, close: boolean): void;
  onDone(): void;
}) {
  const { t, cal } = useI18n();
  const p = t.picker;
  const h = value ? Number(value.slice(0, 2)) : null;
  const m = value ? Number(value.slice(3, 5)) : null;
  const hours = useRef<HTMLDivElement>(null);
  const mins = useRef<HTMLDivElement>(null);
  const minutes = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);

  // Cuộn cột tới giờ/phút đang chọn.
  useEffect(() => {
    for (const box of [hours.current, mins.current]) {
      const el = box?.querySelector<HTMLElement>("[aria-selected=true]");
      if (box && el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    }
  }, [h, m]);

  const set = (nh: number | null, nm: number | null, close = false) =>
    onPick(`${pad(nh ?? h ?? 0)}:${pad(nm ?? m ?? 0)}`, close);

  const col =
    "h-72 overflow-y-auto overscroll-contain scroll-smooth rounded-lg bg-surface-2/50 p-1 [scrollbar-width:thin]";
  const cell = (on: boolean) =>
    cn(
      "block w-full rounded-md py-1.5 text-center text-sm tabular-nums transition-colors",
      on ? "bg-accent font-semibold text-white" : "text-ink/90 hover:bg-surface-2",
    );

  return (
    <div className="select-none">
      <div className={cn("grid gap-3", chi ? "grid-cols-[1fr_1fr_1.35fr]" : "grid-cols-2")}>
        <div>
          <p className="mb-1 text-center text-[11px] font-medium text-muted">{p.hour}</p>
          <div ref={hours} className={col} role="listbox" aria-label={p.hour}>
            {Array.from({ length: 24 }, (_, i) => (
              <button
                key={i}
                type="button"
                role="option"
                aria-selected={i === h}
                className={cell(i === h)}
                onClick={() => set(i, null)}
              >
                {pad(i)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-center text-[11px] font-medium text-muted">{p.minute}</p>
          <div ref={mins} className={col} role="listbox" aria-label={p.minute}>
            {minutes.map((i) => (
              <button
                key={i}
                type="button"
                role="option"
                aria-selected={i === m}
                className={cell(i === m)}
                onClick={() => set(null, i)}
              >
                {pad(i)}
              </button>
            ))}
          </div>
        </div>
        {chi ? (
          <div>
            <p className="mb-1 text-center text-[11px] font-medium text-muted">{p.chiHours}</p>
            <div className="grid h-72 grid-cols-2 content-start gap-1">
              {CHI.map((c, i) => {
                const from = (i * 2 + 23) % 24;
                const on = h !== null && chiOfHour(h) === i;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set((i * 2) % 24, 0)}
                    aria-pressed={on}
                    title={fmt(p.chiRange, { from, to: (from + 2) % 24 })}
                    className={cn(
                      "flex flex-col items-center rounded-md px-1 py-[5px] leading-tight transition-colors",
                      on ? "bg-kim/15 text-kim ring-1 ring-kim/50" : "hover:bg-surface-2",
                    )}
                  >
                    <span className="text-sm font-medium">{cal.chi(c)}</span>
                    <span className="text-[10px] text-muted tabular-nums">
                      {fmt(p.chiRange, { from, to: (from + 2) % 24 })}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
      {presets?.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {presets.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onPick(v, true)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs tabular-nums transition-colors",
                v === value
                  ? "border-accent bg-accent/15 text-accent-ink"
                  : "border-line hover:border-accent/60",
              )}
            >
              {v}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-sm">
        <span className="mr-auto text-lg font-semibold tabular-nums">{value || "––:––"}</span>
        {!required && value ? (
          <button
            type="button"
            onClick={() => onPick("", true)}
            className="rounded-md px-2 py-1 text-muted hover:text-ink"
          >
            {p.clear}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            const n = new Date();
            onPick(`${pad(n.getHours())}:${pad(n.getMinutes() - (n.getMinutes() % step))}`, false);
          }}
          className="rounded-md px-2 py-1 text-accent-ink hover:bg-surface-2"
        >
          {p.now}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="btn-primary rounded-md px-3 py-1 font-semibold text-white"
        >
          {p.done}
        </button>
      </div>
    </div>
  );
}
