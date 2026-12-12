"use client";

import { useActionState, useState } from "react";
import {
  leapMonthOfYear,
  lunarToSolar,
  solarToLunar,
  solarToJd,
  type SolarDate,
} from "@/core/lunar";
import { nextOccurrence } from "@/core/recurrence";
import { eventInputSchema, type EventKind } from "@/modules/events/schema";
import { anniversaryLabel } from "@/modules/events/agenda";
import {
  formatLunar,
  formatSolar,
  KIND_LABELS,
  lunarMonthName,
  RECURRENCE_LABELS,
  WEEKDAYS,
} from "@/lib/vi";
import { cn } from "@/lib/utils";
import type { EventFormState } from "@/app/(app)/events/actions";
import type { EventFormValues } from "@/modules/events/form-values";

const REMINDER_CHOICES = [
  { days: 7, label: "Trước 7 ngày" },
  { days: 3, label: "Trước 3 ngày" },
  { days: 1, label: "Trước 1 ngày" },
  { days: 0, label: "Đúng ngày" },
];

const field =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base hover:border-muted focus:border-ink";
const labelCls = "mb-1 block text-sm font-medium";

interface Props {
  action: (state: EventFormState, fd: FormData) => Promise<EventFormState>;
  initial: EventFormValues;
  id?: string;
  today: SolarDate;
  /** Nhóm gia đình người dùng được thêm sự kiện (owner/editor). */
  families?: { id: string; name: string }[];
  /** Người dùng đã kết nối Telegram thì cho chọn kênh này. */
  telegram?: boolean;
}

export function EventForm({ action, initial, id, today, families = [], telegram = false }: Props) {
  const [v, setV] = useState(initial);
  const [state, formAction, pending] = useActionState(action, {});
  const set = <K extends keyof EventFormValues>(k: K, val: EventFormValues[K]) =>
    setV((p) => ({ ...p, [k]: val }));

  const leapMonth =
    v.calendar === "lunar" && v.year && v.year >= 1900 && v.year <= 2100
      ? leapMonthOfYear(v.year)
      : null;
  const effectiveLeap =
    v.calendar === "lunar" && v.isLeapMonth && (v.year == null || leapMonth === v.month);

  const payload = {
    title: v.title,
    kind: v.kind,
    calendar: v.calendar,
    day: v.day,
    month: v.month,
    year: v.year,
    isLeapMonth: effectiveLeap,
    recurrence: v.recurrence,
    leapMonthPolicy: v.leapMonthPolicy,
    day30Policy: v.day30Policy,
    feb29Policy: v.feb29Policy,
    note: v.note.trim() || null,
    priority: v.priority,
    familyId: v.familyId,
    reminders: [...v.reminderDays]
      .sort((a, b) => b - a)
      .map((daysBefore) => ({
        daysBefore,
        timeOfDay: v.reminderTime,
        channels: v.channels,
        enabled: true,
      })),
  };

  const check = eventInputSchema.safeParse(payload);
  const issue = (path: string) =>
    state.fieldErrors?.[path] ??
    (check.success
      ? undefined
      : check.error.issues.find((i) => i.path.join(".") === path && path !== "title")?.message);

  const preview = (() => {
    if (!check.success) return null;
    const o = nextOccurrence(check.data, today);
    if (!o) return "Sự kiện này đã qua.";
    const days = solarToJd(o.date) - solarToJd(today);
    const label = anniversaryLabel(v.kind, o.anniversary);
    return `${WEEKDAYS[(o.jd + 1) % 7]}, ${formatSolar(o.date)} (${formatLunar(o.lunar)} âm lịch)${
      days === 0 ? ", hôm nay" : `, còn ${days} ngày`
    }${label ? `. ${label}` : ""}${o.adjusted ? ". Ngày đã được dời theo tùy chọn bên dưới" : ""}.`;
  })();

  const maxDay = v.calendar === "lunar" ? 30 : 31;

  /** Đổi lịch âm ↔ dương: nếu có đủ năm thì quy đổi luôn ngày cho đúng. */
  function switchCalendar(cal: "solar" | "lunar") {
    if (cal === v.calendar) return;
    if (v.year) {
      try {
        if (cal === "lunar") {
          const l = solarToLunar({ year: v.year, month: v.month, day: v.day });
          setV((p) => ({
            ...p,
            calendar: cal,
            day: l.day,
            month: l.month,
            year: l.year,
            isLeapMonth: l.isLeap,
          }));
          return;
        }
        const s = lunarToSolar({ year: v.year, month: v.month, day: v.day, isLeap: v.isLeapMonth });
        if (s) {
          setV((p) => ({
            ...p,
            calendar: cal,
            day: s.day,
            month: s.month,
            year: s.year,
            isLeapMonth: false,
          }));
          return;
        }
      } catch {
        // Ngày chưa hợp lệ: chỉ đổi loại lịch.
      }
    }
    setV((p) => ({ ...p, calendar: cal, isLeapMonth: false }));
  }

  return (
    <form action={formAction} className="space-y-6 sm:rounded-xl sm:bg-surface sm:p-7">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />

      <div>
        <label htmlFor="title" className={labelCls}>
          Tên sự kiện
        </label>
        <input
          id="title"
          className={field}
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Giỗ ông nội"
          required
          maxLength={200}
        />
        <FieldError msg={state.fieldErrors?.title} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="kind" className={labelCls}>
            Loại
          </label>
          <select
            id="kind"
            className={field}
            value={v.kind}
            onChange={(e) => set("kind", e.target.value as EventKind)}
          >
            {Object.entries(KIND_LABELS)
              .filter(([k]) => k !== "holiday")
              .map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label htmlFor="recurrence" className={labelCls}>
            Lặp lại
          </label>
          <select
            id="recurrence"
            className={field}
            value={v.recurrence}
            onChange={(e) => set("recurrence", e.target.value as EventFormValues["recurrence"])}
          >
            {Object.entries(RECURRENCE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={labelCls}>Ngày</legend>
        <div
          className="mb-3 inline-flex rounded-lg bg-paper p-1"
          role="radiogroup"
          aria-label="Loại lịch"
        >
          {(["lunar", "solar"] as const).map((cal) => (
            <button
              key={cal}
              type="button"
              role="radio"
              aria-checked={v.calendar === cal}
              onClick={() => switchCalendar(cal)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-semibold",
                v.calendar === cal ? "bg-surface text-ink shadow-sm" : "text-muted",
              )}
            >
              {cal === "lunar" ? "Âm lịch" : "Dương lịch"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[5rem_1fr_7rem] gap-2">
          <select
            aria-label="Ngày"
            className={field}
            value={v.day}
            onChange={(e) => set("day", Number(e.target.value))}
          >
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {v.recurrence === "monthly" ? (
            <div className="flex items-center px-1 text-sm text-muted">hằng tháng</div>
          ) : (
            <select
              aria-label="Tháng"
              className={field}
              value={v.month}
              onChange={(e) => set("month", Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {v.calendar === "lunar" ? lunarMonthName(m) : `tháng ${m}`}
                </option>
              ))}
            </select>
          )}
          <input
            aria-label="Năm"
            inputMode="numeric"
            className={field}
            placeholder="Năm"
            value={v.year ?? ""}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, "").slice(0, 4));
              set("year", n ? n : null);
            }}
          />
        </div>
        <p className="mt-1 text-xs text-muted">
          {v.kind === "memorial"
            ? "Năm mất (không bắt buộc) để tính giỗ lần thứ mấy."
            : v.kind === "birthday"
              ? "Năm sinh (không bắt buộc) để tính tuổi."
              : "Năm gốc, bắt buộc với sự kiện một lần."}
        </p>

        {v.calendar === "lunar" &&
        v.recurrence !== "monthly" &&
        (leapMonth === v.month || effectiveLeap) ? (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={v.isLeapMonth}
              onChange={(e) => set("isLeapMonth", e.target.checked)}
            />
            {v.year
              ? `Năm ${v.year} có tháng ${v.month} nhuận, ngày này thuộc tháng nhuận`
              : "Ngày này thuộc tháng nhuận"}
          </label>
        ) : null}
        <FieldError msg={issue("day") ?? issue("year") ?? issue("isLeapMonth")} />
      </fieldset>

      <PolicyOptions v={v} set={set} />

      <fieldset>
        <legend className={labelCls}>Nhắc tôi</legend>
        <div className="flex flex-wrap gap-2">
          {REMINDER_CHOICES.map((c) => {
            const on = v.reminderDays.includes(c.days);
            return (
              <button
                key={c.days}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  set(
                    "reminderDays",
                    on ? v.reminderDays.filter((d) => d !== c.days) : [...v.reminderDays, c.days],
                  )
                }
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm",
                  on ? "border-son bg-son-soft font-semibold text-son" : "border-line text-muted",
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            lúc
            <input
              type="time"
              className="rounded-md border border-line bg-surface px-2 py-1"
              value={v.reminderTime}
              onChange={(e) => set("reminderTime", e.target.value || "07:00")}
            />
          </label>
          {(telegram ? (["push", "email", "telegram"] as const) : (["push", "email"] as const)).map(
            (ch) => (
              <label key={ch} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={v.channels.includes(ch)}
                  onChange={(e) =>
                    set(
                      "channels",
                      e.target.checked ? [...v.channels, ch] : v.channels.filter((c) => c !== ch),
                    )
                  }
                />
                {ch === "push" ? "Thông báo trên máy" : ch === "email" ? "Email" : "Telegram"}
              </label>
            ),
          )}
        </div>
        <FieldError
          msg={
            v.reminderDays.length > 0 && v.channels.length === 0
              ? "Chọn ít nhất một cách nhắc."
              : undefined
          }
        />
      </fieldset>

      {families.length > 0 ? (
        <div>
          <label htmlFor="family" className={labelCls}>
            Thuộc về
          </label>
          <select
            id="family"
            className={field}
            value={v.familyId ?? ""}
            onChange={(e) => set("familyId", e.target.value || null)}
          >
            <option value="">Chỉ mình tôi</option>
            {families.map((f) => (
              <option key={f.id} value={f.id}>
                Nhóm {f.name} (cả nhà cùng thấy và được nhắc)
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="note" className={labelCls}>
          Ghi chú
        </label>
        <textarea
          id="note"
          rows={3}
          className={field}
          value={v.note}
          onChange={(e) => set("note", e.target.value)}
          placeholder="Mâm cúng, ai lo việc gì…"
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={v.priority >= 2}
          onChange={(e) => set("priority", e.target.checked ? 2 : 0)}
        />
        Đánh dấu quan trọng
      </label>

      {preview ? (
        <p className="rounded-lg bg-kim-soft p-3 text-sm" aria-live="polite">
          <span className="font-semibold">Lần tới: </span>
          {preview}
        </p>
      ) : null}

      {state.error ? (
        <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || (v.reminderDays.length > 0 && v.channels.length === 0)}
        className="w-full rounded-lg bg-son py-3 font-semibold text-white disabled:opacity-50 sm:w-auto sm:px-8"
      >
        {pending ? "Đang lưu…" : id ? "Lưu thay đổi" : "Tạo sự kiện"}
      </button>
    </form>
  );
}

function PolicyOptions({
  v,
  set,
}: {
  v: EventFormValues;
  set: <K extends keyof EventFormValues>(k: K, val: EventFormValues[K]) => void;
}) {
  const showLeap = v.calendar === "lunar" && v.isLeapMonth && v.recurrence === "yearly";
  const show30 = v.calendar === "lunar" && v.day === 30;
  const showFeb29 =
    v.calendar === "solar" && v.day === 29 && v.month === 2 && v.recurrence === "yearly";
  if (!showLeap && !show30 && !showFeb29) return null;
  return (
    <fieldset className="space-y-3 rounded-lg border border-line p-4 text-sm">
      <legend className="px-1 font-medium">Khi ngày này không có trong năm</legend>
      {showLeap ? (
        <Choice
          name="leap"
          label="Những năm sau cúng vào"
          value={v.leapMonthPolicy}
          onChange={(x) => set("leapMonthPolicy", x)}
          options={[
            ["regular_month", `Tháng ${v.month} thường (phổ biến)`],
            ["leap_month", `Tháng ${v.month} nhuận nếu năm đó có, không thì tháng thường`],
            ["both", "Cả tháng thường và tháng nhuận"],
          ]}
        />
      ) : null}
      {show30 ? (
        <Choice
          name="day30"
          label="Tháng âm chỉ có 29 ngày thì"
          value={v.day30Policy}
          onChange={(x) => set("day30Policy", x)}
          options={[
            ["use_29", "Làm vào ngày 29"],
            ["use_1_next", "Làm vào mùng 1 tháng sau"],
          ]}
        />
      ) : null}
      {showFeb29 ? (
        <Choice
          name="feb29"
          label="Năm không nhuận thì"
          value={v.feb29Policy}
          onChange={(x) => set("feb29Policy", x)}
          options={[
            ["feb28", "Ngày 28/02"],
            ["mar1", "Ngày 01/03"],
          ]}
        />
      ) : null}
    </fieldset>
  );
}

function Choice<T extends string>({
  name,
  label,
  value,
  onChange,
  options,
}: {
  name: string;
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-1 text-muted">{label}</p>
      {options.map(([val, text]) => (
        <label key={val} className="flex items-start gap-2 py-0.5">
          <input
            type="radio"
            name={name}
            className="mt-1"
            checked={value === val}
            onChange={() => onChange(val)}
          />
          {text}
        </label>
      ))}
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm text-son">{msg}</p> : null;
}
