"use client";

import { useState } from "react";
import { translateMessage } from "@/i18n/server-messages";
import { useFormAction } from "@/components/use-form-action";
import {
  leapMonthOfYear,
  lunarToSolar,
  solarToLunar,
  solarToJd,
  type SolarDate,
} from "@/core/lunar";
import { nextOccurrence } from "@/core/recurrence";
import { CHANNELS, eventInputSchema, type EventKind } from "@/modules/events/schema";
import { KIND_LABELS, RECURRENCE_LABELS } from "@/lib/vi";
import { anniversaryText, kindLabel, recurrenceLabel } from "@/core/i18n";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { ReminderEditor } from "@/components/reminder-editor";
import { SoundPicker } from "@/components/sound-picker";
import type { EventFormState } from "@/app/(app)/events/actions";
import type { EventFormValues } from "@/modules/events/form-values";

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
  /** Nhận được email nhắc (đã đăng nhập và máy chủ gửi được mail). */
  email?: boolean;
}

export function EventForm({
  action,
  initial,
  id,
  today,
  families = [],
  telegram = false,
  email = false,
}: Props) {
  const { t, cal, locale } = useI18n();
  const [v, setV] = useState(initial);
  const { state, onSubmit, pending } = useFormAction(action, {});
  // Mở sẵn phần tùy chọn khi sự kiện đang dùng tới nó, để không giấu mất cài đặt đã chọn.
  const [moreOpen, setMoreOpen] = useState(
    initial.recurrence !== "yearly" ||
      initial.note !== "" ||
      initial.priority > 0 ||
      initial.sound !== null,
  );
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
    reminders: v.reminders.map((r) => ({
      daysBefore: r.daysBefore,
      timeOfDay: r.time,
      channels: v.channels,
      enabled: true,
    })),
    sound: v.sound,
  };

  const check = eventInputSchema.safeParse(payload);
  const issue = (path: string) => {
    if (state.fieldErrors?.[path]) return state.fieldErrors[path];
    const found = check.success
      ? undefined
      : check.error.issues.find((i) => i.path.join(".") === path && path !== "title");
    return found && translateMessage(locale, found.message);
  };

  // Lần tới chỉ phụ thuộc ngày: tính được ngay cả khi chưa gõ tên.
  const dated = eventInputSchema.safeParse({ ...payload, title: v.title.trim() || "…" });
  const occurrence = dated.success ? (nextOccurrence(dated.data, today)?.date ?? null) : null;

  const preview = (() => {
    if (!dated.success) return null;
    const o = nextOccurrence(dated.data, today);
    if (!o) return t.form.passed;
    const days = solarToJd(o.date) - solarToJd(today);
    const label = anniversaryText(locale, v.kind, o.anniversary);
    return `${cal.weekdays[(o.jd + 1) % 7]}, ${cal.solar(o.date)} (${cal.lunarLabeled(o.lunar)})${
      days === 0 ? t.form.previewToday : fmt(t.form.previewDays, { n: days })
    }${label ? `. ${label}` : ""}${o.adjusted ? t.form.previewAdjusted : ""}.`;
  })();

  /** Chỉ có một cách nhắc thì khỏi hỏi. */
  const channelChoices = CHANNELS.filter(
    (ch) => ch === "push" || (ch === "email" ? email : telegram) || initial.channels.includes(ch),
  );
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
    <form onSubmit={onSubmit} className="space-y-6 sm:rounded-xl sm:bg-surface sm:p-7">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />

      <div>
        <label htmlFor="title" className={labelCls}>
          {t.form.title}
        </label>
        <input
          id="title"
          className={field}
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder={
            v.kind === "memorial"
              ? t.form.titlePlaceholder
              : v.kind === "birthday"
                ? t.form.titlePlaceholderBirthday
                : v.kind === "wedding"
                  ? t.form.titlePlaceholderWedding
                  : t.form.titlePlaceholderOther
          }
          required
          maxLength={200}
        />
        <FieldError msg={state.fieldErrors?.title} />
      </div>

      <div>
        <div>
          <label htmlFor="kind" className={labelCls}>
            {t.form.kind}
          </label>
          <select
            id="kind"
            className={field}
            value={v.kind}
            onChange={(e) => set("kind", e.target.value as EventKind)}
          >
            {Object.keys(KIND_LABELS)
              .filter((k) => k !== "holiday")
              .map((k) => (
                <option key={k} value={k}>
                  {kindLabel(locale, k)}
                </option>
              ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={labelCls}>{t.form.date}</legend>
        <div
          className="mb-3 inline-flex rounded-lg bg-paper p-1"
          role="radiogroup"
          aria-label={t.form.calendarType}
        >
          {(["lunar", "solar"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={v.calendar === c}
              onClick={() => switchCalendar(c)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-semibold",
                v.calendar === c ? "bg-surface text-ink shadow-sm" : "text-muted",
              )}
            >
              {c === "lunar" ? t.common.lunar : t.common.solar}
            </button>
          ))}
        </div>

        <div className="date-row">
          <select
            aria-label={t.common.day}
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
            <div className="flex items-center px-1 text-sm text-muted">{t.form.monthly}</div>
          ) : (
            <select
              aria-label={t.common.month}
              className={field}
              value={v.month}
              onChange={(e) => set("month", Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {v.calendar === "lunar" ? cal.lunarMonth(m) : fmt(t.form.solarMonth, { m })}
                </option>
              ))}
            </select>
          )}
          <input
            aria-label={t.common.year}
            inputMode="numeric"
            className={field}
            placeholder={t.form.yearPlaceholder}
            value={v.year ?? ""}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, "").slice(0, 4));
              set("year", n ? n : null);
            }}
          />
        </div>
        <p className="mt-1 text-xs text-muted">
          {v.kind === "memorial"
            ? t.form.yearHintMemorial
            : v.kind === "birthday"
              ? t.form.yearHintBirthday
              : t.form.yearHintOther}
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
              ? fmt(t.form.leapWithYear, { year: v.year, month: v.month })
              : t.form.leapNoYear}
          </label>
        ) : null}
        <FieldError msg={issue("day") ?? issue("year") ?? issue("isLeapMonth")} />
      </fieldset>

      <PolicyOptions v={v} set={set} t={t} />

      <fieldset>
        <legend className={labelCls}>{t.form.remind}</legend>
        <ReminderEditor
          rows={v.reminders}
          onChange={(rows) => set("reminders", rows)}
          occurrence={occurrence}
          today={today}
          t={t}
        />
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
          {(channelChoices.length > 1 || v.channels.length === 0 ? channelChoices : []).map(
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
                {t.form[ch]}
              </label>
            ),
          )}
        </div>
        <FieldError
          msg={
            v.reminders.length > 0 && v.channels.length === 0
              ? t.form.needChannel
              : issue("reminders")
          }
        />
      </fieldset>

      {families.length > 0 ? (
        <div>
          <label htmlFor="family" className={labelCls}>
            {t.form.belongsTo}
          </label>
          <select
            id="family"
            className={field}
            value={v.familyId ?? ""}
            onChange={(e) => set("familyId", e.target.value || null)}
          >
            <option value="">{t.form.onlyMe}</option>
            {families.map((f) => (
              <option key={f.id} value={f.id}>
                {fmt(t.form.familyOption, { name: f.name })}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <details
        className="group rounded-lg border border-line px-4 py-3"
        open={moreOpen}
        onToggle={(e) => setMoreOpen(e.currentTarget.open)}
      >
        <summary className="cursor-pointer text-sm font-medium">{t.form.more}</summary>
        <div className="mt-4 space-y-5">
          <div>
            <label htmlFor="recurrence" className={labelCls}>
              {t.form.recurrence}
            </label>
            <select
              id="recurrence"
              className={field}
              value={v.recurrence}
              onChange={(e) => set("recurrence", e.target.value as EventFormValues["recurrence"])}
            >
              {Object.keys(RECURRENCE_LABELS).map((k) => (
                <option key={k} value={k}>
                  {recurrenceLabel(locale, k)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="note" className={labelCls}>
              {t.form.note}
            </label>
            <textarea
              id="note"
              rows={3}
              className={field}
              value={v.note}
              onChange={(e) => set("note", e.target.value)}
              placeholder={t.form.notePlaceholder}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={v.priority >= 2}
              onChange={(e) => set("priority", e.target.checked ? 2 : 0)}
            />
            {t.form.important}
          </label>

          <div className="mt-3">
            <label htmlFor="sound" className="mb-1 block text-sm text-muted">
              {t.sounds.label}
            </label>
            <SoundPicker
              id="sound"
              value={v.sound}
              onChange={(s) => set("sound", s)}
              t={t}
              inherit
            />
            <p className="mt-1 text-xs text-muted">{t.sounds.webNote}</p>
          </div>
        </div>
      </details>

      {preview ? (
        <p className="rounded-lg bg-kim-soft p-3 text-sm" aria-live="polite">
          <span className="font-semibold">{t.form.nextLabel}</span>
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
        disabled={pending || (v.reminders.length > 0 && v.channels.length === 0)}
        className="btn-primary w-full rounded-lg py-3 font-semibold text-white disabled:opacity-50 sm:w-auto sm:px-8"
      >
        {pending ? t.common.saving : id ? t.form.saveChanges : t.form.create}
      </button>
    </form>
  );
}

function PolicyOptions({
  v,
  set,
  t,
}: {
  t: Messages;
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
      <legend className="px-1 font-medium">{t.form.missingTitle}</legend>
      {showLeap ? (
        <Choice
          name="leap"
          label={t.form.leapLabel}
          value={v.leapMonthPolicy}
          onChange={(x) => set("leapMonthPolicy", x)}
          options={[
            ["regular_month", fmt(t.form.leapRegular, { m: v.month })],
            ["leap_month", fmt(t.form.leapLeap, { m: v.month })],
            ["both", t.form.leapBoth],
          ]}
        />
      ) : null}
      {show30 ? (
        <Choice
          name="day30"
          label={t.form.day30Label}
          value={v.day30Policy}
          onChange={(x) => set("day30Policy", x)}
          options={[
            ["use_29", t.form.day30Use29],
            ["use_1_next", t.form.day30Next],
          ]}
        />
      ) : null}
      {showFeb29 ? (
        <Choice
          name="feb29"
          label={t.form.feb29Label}
          value={v.feb29Policy}
          onChange={(x) => set("feb29Policy", x)}
          options={[
            ["feb28", t.form.feb28],
            ["mar1", t.form.mar1],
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
