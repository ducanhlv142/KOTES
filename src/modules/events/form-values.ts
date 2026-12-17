import type { EventWithRules } from "./service";
import type { Channel, EventKind } from "./schema";
import { isSoundId, type SoundId } from "@/core/sounds";

/** Một lời nhắc trong form: nhắc trước bao nhiêu ngày, lúc mấy giờ. */
export interface ReminderRow {
  daysBefore: number;
  time: string;
}

/** Trạng thái form tạo/sửa sự kiện (phía client). */
export interface EventFormValues {
  title: string;
  kind: EventKind;
  calendar: "solar" | "lunar";
  day: number;
  month: number;
  year: number | null;
  isLeapMonth: boolean;
  recurrence: "yearly" | "monthly" | "once";
  leapMonthPolicy: "regular_month" | "leap_month" | "both";
  day30Policy: "use_29" | "use_1_next";
  feb29Policy: "feb28" | "mar1";
  note: string;
  priority: number;
  reminders: ReminderRow[];
  channels: Channel[];
  /** Âm thanh riêng trên app điện thoại; null = theo cài đặt chung. */
  sound: SoundId | null;
  familyId: string | null;
}

export function emptyFormValues(): EventFormValues {
  return {
    title: "",
    kind: "memorial",
    calendar: "lunar",
    day: 1,
    month: 1,
    year: null,
    isLeapMonth: false,
    recurrence: "yearly",
    leapMonthPolicy: "regular_month",
    day30Policy: "use_29",
    feb29Policy: "feb28",
    note: "",
    priority: 0,
    reminders: [3, 1, 0].map((daysBefore) => ({ daysBefore, time: "07:00" })),
    channels: ["push"],
    sound: null,
    familyId: null,
  };
}

export function eventToFormValues(e: EventWithRules): EventFormValues {
  const rules = e.rules.filter((r) => r.enabled);
  const channels = new Set<Channel>();
  for (const r of rules) for (const c of JSON.parse(r.channels) as Channel[]) channels.add(c);
  return {
    title: e.title,
    kind: e.kind as EventKind,
    calendar: e.calendar as EventFormValues["calendar"],
    day: e.day,
    month: e.month,
    year: e.year,
    isLeapMonth: e.isLeapMonth,
    recurrence: e.recurrence as EventFormValues["recurrence"],
    leapMonthPolicy: e.leapMonthPolicy as EventFormValues["leapMonthPolicy"],
    day30Policy: e.day30Policy as EventFormValues["day30Policy"],
    feb29Policy: e.feb29Policy as EventFormValues["feb29Policy"],
    note: e.note ?? "",
    priority: e.priority,
    reminders: rules
      .map((r) => ({ daysBefore: r.daysBefore, time: r.timeOfDay }))
      .sort((a, b) => b.daysBefore - a.daysBefore || a.time.localeCompare(b.time)),
    channels: channels.size ? [...channels] : ["push"],
    sound: isSoundId(e.sound) ? e.sound : null,
    familyId: e.familyId,
  };
}
