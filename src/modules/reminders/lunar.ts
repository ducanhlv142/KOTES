// Nhắc mùng 1 và Rằm hằng tháng mà không cần tạo sự kiện. Hàm thuần: nhận `now` để test được.

import { z } from "zod";
import { solarToLunar, type LunarDate, type SolarDate } from "@/core/lunar";
import { addDays, toIso } from "@/core/recurrence";
import { SOUND_IDS } from "@/core/sounds";
import { localDateTime, zonedToUtc } from "@/core/time/zone";
import { CHANNELS, type Channel } from "@/modules/events/schema";
import {
  dateLine,
  NOTIFY_TEXT,
  type NotificationMessage,
  type NotifyLocale,
} from "@/modules/notifications/message";
import { lunarMonthName } from "@/lib/vi";
import { DEFAULT_GRACE_MS } from "./schedule";

export const lunarPrefSchema = z.object({
  enabled: z.boolean(),
  days: z
    .array(z.union([z.literal(1), z.literal(15)]))
    .min(1, "Chọn mùng 1 hoặc Rằm")
    .max(2),
  daysBefore: z
    .array(z.number().int().min(0).max(30))
    .min(1, "Chọn ít nhất một lần nhắc")
    .max(5)
    .refine((a) => new Set(a).size === a.length, "Có lần nhắc bị trùng"),
  timeOfDay: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ nhắc dạng HH:MM"),
  channels: z.array(z.enum(CHANNELS)).min(1, "Chọn ít nhất một cách nhận").max(3),
  sound: z.enum(SOUND_IDS).nullable(),
});
export type LunarPrefInput = z.infer<typeof lunarPrefSchema>;

export const DEFAULT_LUNAR_PREF: LunarPrefInput = {
  enabled: false,
  days: [1, 15],
  daysBefore: [0],
  timeOfDay: "06:00",
  channels: ["push"],
  sound: null,
};

export interface LunarPrefRow {
  userId: string;
  timezone: string;
  days: number[];
  daysBefore: number[];
  timeOfDay: string;
  channels: Channel[];
}

export interface DueLunar {
  userId: string;
  channel: Channel;
  occurrence: SolarDate;
  lunar: LunarDate;
  daysBefore: number;
  fireAt: Date;
  /** Khóa chống gửi trùng: ngày xảy ra + số ngày nhắc trước. */
  periodKey: string;
}

/** Các lời nhắc mùng 1/Rằm đến hạn (trễ không quá `graceMs`). */
export function dueLunarReminders(
  prefs: readonly LunarPrefRow[],
  now: Date,
  graceMs = DEFAULT_GRACE_MS,
): DueLunar[] {
  const out: DueLunar[] = [];
  for (const p of prefs) {
    const local = localDateTime(now, p.timezone);
    const today = { year: local.year, month: local.month, day: local.day };
    // Ngày nhắc có thể là hôm qua (trễ qua nửa đêm) hoặc hôm nay.
    for (const fireDate of [addDays(today, -1), today]) {
      const fireAt = zonedToUtc(fireDate, p.timeOfDay, p.timezone);
      const late = now.getTime() - fireAt.getTime();
      if (late < 0 || late > graceMs) continue;
      for (const b of p.daysBefore) {
        const occurrence = addDays(fireDate, b);
        const lunar = solarToLunar(occurrence);
        if (!p.days.includes(lunar.day)) continue;
        for (const channel of p.channels)
          out.push({
            userId: p.userId,
            channel,
            occurrence,
            lunar,
            daysBefore: b,
            fireAt,
            periodKey: `${toIso(occurrence)}+${b}`,
          });
      }
    }
  }
  return out;
}

/** Tên gọi: "Rằm tháng Bảy (lễ Vu Lan)", "Mùng 1 tháng Mười một nhuận"… */
export function lunarDayTitle(l: LunarDate, locale: NotifyLocale = "vi"): string {
  if (locale === "en") {
    if (!l.isLeap) {
      if (l.month === 1 && l.day === 1) return "Lunar New Year's Day";
      if (l.day === 15 && l.month === 1) return "Lantern Festival (full moon of month 1)";
      if (l.day === 15 && l.month === 7) return "Vu Lan (full moon of month 7)";
      if (l.day === 15 && l.month === 8) return "Mid-Autumn Festival";
    }
    const month = `${l.isLeap ? "leap " : ""}lunar month ${l.month}`;
    return l.day === 15 ? `Full moon of ${month}` : `1st day of ${month}`;
  }
  if (!l.isLeap) {
    if (l.month === 1 && l.day === 1) return "Mùng 1 Tết Nguyên Đán";
    if (l.day === 15 && l.month === 1) return "Rằm tháng Giêng (Tết Nguyên Tiêu)";
    if (l.day === 15 && l.month === 7) return "Rằm tháng Bảy (lễ Vu Lan)";
    if (l.day === 15 && l.month === 8) return "Rằm tháng Tám (Tết Trung Thu)";
  }
  const month = lunarMonthName(l.month, l.isLeap);
  return l.day === 15 ? `Rằm ${month}` : `Mùng 1 ${month}`;
}

export function lunarReminderMessage(
  occurrence: SolarDate,
  lunar: LunarDate,
  daysUntil: number,
  locale: NotifyLocale = "vi",
): NotificationMessage {
  const t = NOTIFY_TEXT[locale];
  return {
    title: `${lunarDayTitle(lunar, locale)}, ${t.when(daysUntil)}`,
    body: `${dateLine(locale, occurrence, lunar)}.`,
    actions: t.actions,
    lang: locale,
    url: `/dashboard?d=${toIso(occurrence)}`,
    tag: `lunar-${toIso(occurrence)}`,
  };
}
