"use client";

import { useI18n } from "@/i18n/client";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { SolarDate } from "@/core/lunar";
import type { EventFormValues } from "@/modules/events/form-values";
import type { EventFormState } from "@/app/(app)/events/actions";
import { EventForm } from "./event-form";

interface Props {
  action: (state: EventFormState, fd: FormData) => Promise<EventFormState>;
  initial: EventFormValues;
  today: SolarDate;
  aiEnabled: boolean;
  families?: { id: string; name: string }[];
  telegram?: boolean;
  email?: boolean;
}

/** Trang thêm sự kiện: ô "nhập nhanh bằng câu" (AI) điền sẵn form, người dùng xem lại rồi mới lưu. */
export function NewEventClient({
  action,
  initial,
  today,
  aiEnabled,
  families,
  telegram,
  email,
}: Props) {
  const { t } = useI18n();
  const [values, setValues] = useState(initial);
  const [version, setVersion] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function fill() {
    setBusy(true);
    setError(null);
    setNotes([]);
    try {
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const d = json.draft as Record<string, unknown>;
      const reminders = (d.reminders as { daysBefore: number }[] | undefined)?.map(
        (r) => r.daysBefore,
      );
      setValues((v) => ({
        ...v,
        title: typeof d.title === "string" ? d.title : v.title,
        kind: (d.kind as EventFormValues["kind"]) ?? v.kind,
        calendar: (d.calendar as EventFormValues["calendar"]) ?? v.calendar,
        day: Number(d.day) || v.day,
        month: Number(d.month) || v.month,
        year: typeof d.year === "number" ? d.year : null,
        isLeapMonth: d.isLeapMonth === true,
        recurrence: (d.recurrence as EventFormValues["recurrence"]) ?? v.recurrence,
        note: typeof d.note === "string" ? d.note : v.note,
        reminders: reminders?.length
          ? [...new Set(reminders)].map((daysBefore) => ({
              daysBefore,
              time: v.reminders[0]?.time ?? "07:00",
            }))
          : v.reminders,
      }));
      setVersion((n) => n + 1);
      setNotes([...json.issues, ...json.questions]);
    } catch (err) {
      setError((err as Error).message || t.quick.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {aiEnabled ? (
        <div className="mb-8 rounded-xl bg-surface p-4">
          <label htmlFor="quick" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
            <Sparkles className="size-4 text-kim" aria-hidden />
            {t.quick.label}
          </label>
          <div className="flex gap-2">
            <input
              id="quick"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && text.trim().length >= 3) {
                  e.preventDefault();
                  void fill();
                }
              }}
              placeholder={t.quick.placeholder}
              className="min-w-0 flex-1 rounded-md border border-line bg-paper px-3 py-2 text-base"
            />
            <button
              type="button"
              onClick={fill}
              disabled={busy || text.trim().length < 3}
              className="btn-primary shrink-0 rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {busy ? t.quick.reading : t.quick.fill}
            </button>
          </div>
          {error ? <p className="mt-2 text-sm text-son">{error}</p> : null}
          {notes.length ? (
            <ul className="mt-2 list-disc pl-5 text-sm text-muted">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          ) : version > 0 && !error ? (
            <p className="mt-2 text-sm text-muted">{t.quick.filled}</p>
          ) : null}
        </div>
      ) : null}
      <EventForm
        key={version}
        action={action}
        initial={values}
        today={today}
        families={families}
        telegram={telegram}
        email={email}
      />
    </>
  );
}
