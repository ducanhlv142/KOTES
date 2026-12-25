// Danh sách lời nhắc sắp tới của một người, để app điện thoại tự hẹn giờ trên máy:
// không cần dịch vụ đẩy, vẫn nhắc khi máy chủ tắt. Cùng cách tính và câu chữ với worker.

import { solarToLunar } from "../lunar";
import { addDays, occurrencesBetween } from "../recurrence";
import type { SoundId } from "../sounds";
import { localDateTime, zonedToUtc } from "../time/zone";
import { reminderMessage, type NotifyLocale } from "./message";
import { lunarReminderMessage, type LunarPrefInput } from "./lunar";
import type { RuleInput } from "./schedule";

export interface UpcomingReminder {
  /** Thời điểm nhắc (ISO, UTC). */
  at: string;
  title: string;
  body: string;
  url: string;
  sound: SoundId;
}

export interface PlanInput {
  rules: (Omit<RuleInput, "recipients"> & { sound: SoundId | null })[];
  lunar: LunarPrefInput;
  sound: SoundId;
  /** null: theo đồng hồ của máy. */
  timezone: string | null;
  locale: NotifyLocale;
  now: Date;
  /** Số ngày nhìn trước. */
  days: number;
  limit: number;
  /** Các lần đã bấm "Đã chuẩn bị xong": "<eventId>|<ngày xảy ra>". */
  done?: ReadonlySet<string>;
}

/** Hàm thuần: các lời nhắc qua thông báo điện thoại từ `now`, sớm nhất trước. */
export function planUpcoming(p: PlanInput): UpcomingReminder[] {
  const local = localDateTime(p.now, p.timezone);
  const today = { year: local.year, month: local.month, day: local.day };
  const end = addDays(today, p.days);
  const out: UpcomingReminder[] = [];
  const add = (at: Date, m: { title: string; body: string; url: string }, sound: SoundId) => {
    if (at > p.now)
      out.push({ at: at.toISOString(), title: m.title, body: m.body, url: m.url, sound });
  };

  for (const r of p.rules) {
    if (!r.channels.includes("push")) continue;
    for (const occ of occurrencesBetween(r.event, today, addDays(end, r.daysBefore))) {
      if (p.done?.has(`${r.event.id}|${occ.iso}`)) continue;
      const msg = reminderMessage({
        eventId: r.event.id,
        title: r.event.title,
        kind: r.event.kind,
        date: occ.date,
        lunar: occ.lunar,
        anniversary: occ.anniversary,
        daysUntil: r.daysBefore,
        locale: p.locale,
      });
      const fireDate = addDays(occ.date, -r.daysBefore);
      add(zonedToUtc(fireDate, r.timeOfDay, p.timezone), msg, r.sound ?? p.sound);
    }
  }

  if (p.lunar.enabled && p.lunar.channels.includes("push"))
    for (let i = 0; i <= p.days; i++)
      for (const before of p.lunar.daysBefore) {
        const fireDate = addDays(today, i);
        const date = addDays(fireDate, before);
        const lunar = solarToLunar(date);
        if (!(p.lunar.days as number[]).includes(lunar.day)) continue;
        add(
          zonedToUtc(fireDate, p.lunar.timeOfDay, p.timezone),
          lunarReminderMessage(date, lunar, before, p.locale),
          p.lunar.sound ?? p.sound,
        );
      }

  return out.sort((a, b) => a.at.localeCompare(b.at)).slice(0, p.limit);
}
