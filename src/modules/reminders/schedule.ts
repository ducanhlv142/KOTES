// Tính các lời nhắc đến hạn. Hàm thuần: không đụng DB, nhận `now` để test được.

import { solarToJd } from "@/core/lunar";
import {
  addDays,
  occurrencesBetween,
  type Occurrence,
  type RecurringSpec,
} from "@/core/recurrence";
import { localDateTime, zonedToUtc } from "@/core/time/zone";
import type { Channel } from "@/modules/events/schema";

export interface Recipient {
  userId: string;
  timezone: string;
}

export interface RuleInput {
  ruleId: string;
  daysBefore: number;
  timeOfDay: string;
  channels: Channel[];
  event: RecurringSpec & { id: string; title: string; kind: string };
  recipients: Recipient[];
}

export interface DueReminder {
  ruleId: string;
  eventId: string;
  userId: string;
  channel: Channel;
  occurrence: Occurrence;
  fireAt: Date;
}

/** Quá hạn lâu hơn mức này (vd worker tắt cả ngày) thì bỏ, tránh nhắc muộn vô nghĩa. */
export const DEFAULT_GRACE_MS = 6 * 60 * 60 * 1000;

export function dueReminders(
  rules: readonly RuleInput[],
  now: Date,
  graceMs = DEFAULT_GRACE_MS,
): DueReminder[] {
  const out: DueReminder[] = [];
  for (const rule of rules) {
    for (const r of rule.recipients) {
      const local = localDateTime(now, r.timezone);
      const today = { year: local.year, month: local.month, day: local.day };
      // Lần xảy ra mà ngày nhắc rơi vào hôm qua, hôm nay hoặc ngày mai (giờ địa phương).
      const from = addDays(today, rule.daysBefore - 1);
      const to = addDays(today, rule.daysBefore + 1);
      for (const occ of occurrencesBetween(rule.event, from, to)) {
        const fireAt = zonedToUtc(addDays(occ.date, -rule.daysBefore), rule.timeOfDay, r.timezone);
        const late = now.getTime() - fireAt.getTime();
        if (late < 0 || late > graceMs) continue;
        for (const channel of rule.channels) {
          out.push({
            ruleId: rule.ruleId,
            eventId: rule.event.id,
            userId: r.userId,
            channel,
            occurrence: occ,
            fireAt,
          });
        }
      }
    }
  }
  return out;
}

/** Số ngày từ "hôm nay" (giờ địa phương) đến ngày xảy ra. */
export function daysUntil(occurrenceIso: string, now: Date, timeZone: string): number {
  const l = localDateTime(now, timeZone);
  const [y, m, d] = occurrenceIso.split("-").map(Number);
  return solarToJd({ year: y, month: m, day: d }) - solarToJd(l);
}

/** Thời điểm thử lại sau lần gửi thất bại thứ `attempts` (1-based); null = bỏ cuộc. */
export function nextRetryAt(attempts: number, now: Date): Date | null {
  const backoffMin = [1, 5, 30, 120];
  if (attempts > backoffMin.length) return null;
  return new Date(now.getTime() + backoffMin[attempts - 1] * 60_000);
}
