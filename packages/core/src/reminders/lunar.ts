// Nhắc mùng 1 và Rằm hằng tháng mà không cần tạo sự kiện. Hàm thuần: nhận `now` để test được.

import { z } from "zod";
import { solarToLunar, type LunarDate, type SolarDate } from "../lunar";
import { addDays, toIso } from "../recurrence";
import { SOUND_IDS, type SoundId } from "../sounds";
import { localDateTime, zonedToUtc } from "../time/zone";
import { CHANNELS, type Channel } from "../events/schema";
import {
  dateLine,
  NOTIFY_TEXT,
  sentences,
  type NotificationMessage,
  type NotifyLocale,
} from "./message";
import { lunarMonthName } from "../vi";
import { calendarText } from "../i18n";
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

export interface NotifyPrefs {
  sound: SoundId;
  lunar: LunarPrefInput;
}

export const notifyPrefsPatchSchema = z
  .object({ sound: z.enum(SOUND_IDS), lunar: lunarPrefSchema })
  .partial();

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
const LUNAR_TITLES: Record<
  "zh" | "ja" | "ko",
  {
    tet: string;
    m1: string;
    m7: string;
    m8: string;
    day1(month: string): string;
    day15(month: string): string;
  }
> = {
  zh: {
    tet: "春节（正月初一）",
    m1: "元宵节（正月十五）",
    m7: "中元节·盂兰盆（七月十五）",
    m8: "中秋节（八月十五）",
    day1: (m) => `农历${m}初一`,
    day15: (m) => `农历${m}十五`,
  },
  ja: {
    tet: "旧正月（テト）",
    m1: "元宵節（旧暦1月15日）",
    m7: "盂蘭盆（旧暦7月15日）",
    m8: "中秋節（旧暦8月15日）",
    day1: (m) => `旧暦${m}1日`,
    day15: (m) => `旧暦${m}15日（満月）`,
  },
  ko: {
    tet: "설날 (음력 1월 1일)",
    m1: "정월대보름",
    m7: "백중 (음력 7월 15일)",
    m8: "추석 (음력 8월 15일)",
    day1: (m) => `음력 ${m} 초하루`,
    day15: (m) => `음력 ${m} 보름`,
  },
};

export function lunarDayTitle(l: LunarDate, locale: NotifyLocale = "vi"): string {
  if (locale === "zh" || locale === "ja" || locale === "ko") {
    const x = LUNAR_TITLES[locale];
    if (!l.isLeap) {
      if (l.month === 1 && l.day === 1) return x.tet;
      if (l.day === 15 && l.month === 1) return x.m1;
      if (l.day === 15 && l.month === 7) return x.m7;
      if (l.day === 15 && l.month === 8) return x.m8;
    }
    const month = calendarText(locale).lunarMonth(l.month, l.isLeap);
    return l.day === 15 ? x.day15(month) : x.day1(month);
  }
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
    title: t.title(lunarDayTitle(lunar, locale), t.when(daysUntil)),
    body: sentences(locale, [dateLine(locale, occurrence, lunar)]),
    actions: t.actions,
    lang: locale,
    url: `/dashboard?d=${toIso(occurrence)}`,
    tag: `lunar-${toIso(occurrence)}`,
  };
}
