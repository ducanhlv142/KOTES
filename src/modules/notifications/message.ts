// Nội dung thông báo (dùng chung cho push, email, Telegram).

import { solarToJd, type LunarDate, type SolarDate } from "@/core/lunar";
import { anniversaryLabel, type AgendaItem } from "@/modules/events/agenda";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import type { SoundId } from "@/core/sounds";
import { anniversaryText, calendarText, holidayName, type Locale } from "@/core/i18n";

export interface NotificationMessage {
  title: string;
  body: string;
  /** Đường dẫn trong app khi bấm vào thông báo. */
  url: string;
  /** Gộp thông báo trùng trên máy (cùng sự kiện, cùng lần). */
  tag: string;
  /** Âm thanh trên app điện thoại; trình duyệt bỏ qua (không đổi được tiếng). */
  sound?: SoundId;
  /** Nhãn nút trên thông báo trình duyệt và dòng cuối email, theo ngôn ngữ người nhận. */
  actions?: { snooze: string; done: string; open: string };
  /** Ngôn ngữ của thông báo (thuộc tính lang trên trình duyệt). */
  lang?: string;
}

/**
 * Thông báo có tiếng Việt và tiếng Anh. Tiếng Trung, Nhật, Hàn vẫn nhận tiếng Việt
 * (chưa có bản dịch cho phần này).
 */
export type NotifyLocale = "vi" | "en";
export const notifyLocale = (l: string | null | undefined): NotifyLocale =>
  l === "en" ? "en" : "vi";

export const NOTIFY_TEXT = {
  vi: {
    when: (days: number) =>
      days <= 0
        ? "hôm nay"
        : days === 1
          ? "ngày mai"
          : days === 2
            ? "ngày kia"
            : `còn ${days} ngày`,
    lunarSuffix: " âm lịch",
    tasks: "Phần việc của bạn",
    today: "Hôm nay",
    thisWeek: "Tuần này",
    digestTitle: (scope: string, n: number) => `${scope} có ${n} ngày cần nhớ`,
    more: (n: number) => `và ${n} mục khác`,
    actions: { snooze: "Nhắc lại sau 1 giờ", done: "Đã chuẩn bị xong", open: "Xem trong KOTES" },
    testTitle: "KOTES đã bật thông báo",
    testBody: "Bạn sẽ nhận lời nhắc giỗ, sinh nhật và ngày lễ ở đây.",
  },
  en: {
    when: (days: number) => (days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`),
    lunarSuffix: "",
    tasks: "Your tasks",
    today: "Today",
    thisWeek: "This week",
    digestTitle: (scope: string, n: number) =>
      `${scope}: ${n} ${n === 1 ? "day" : "days"} to remember`,
    more: (n: number) => `and ${n} more`,
    actions: { snooze: "Remind me in 1 hour", done: "All prepared", open: "Open in KOTES" },
    testTitle: "KOTES notifications are on",
    testBody: "You'll get reminders for anniversaries, birthdays and holidays here.",
  },
} as const;

/** "Thứ bảy, 20/12/2026 (mùng 1 tháng Mười một âm lịch)" / "Saturday, Dec 20, 2026 (day 1 of lunar month 11)". */
export function dateLine(locale: NotifyLocale, date: SolarDate, lunar: LunarDate): string {
  if (locale === "vi") {
    const weekday = WEEKDAYS[(solarToJd(date) + 1) % 7];
    return `${weekday}, ${formatSolar(date)} (${formatLunar(lunar)} âm lịch)`;
  }
  const cal = calendarText(locale as Locale);
  return `${cal.weekdays[(solarToJd(date) + 1) % 7]}, ${cal.solar(date)} (${cal.lunarLabeled(lunar)})`;
}

export function reminderMessage(input: {
  eventId: string;
  title: string;
  kind: string;
  date: SolarDate;
  lunar: LunarDate;
  anniversary: number | null;
  daysUntil: number;
  /** Việc được phân công cho người nhận (chưa xong). */
  tasks?: string[];
  locale?: NotifyLocale;
}): NotificationMessage {
  const locale = input.locale ?? "vi";
  const t = NOTIFY_TEXT[locale];
  const label =
    locale === "vi"
      ? anniversaryLabel(input.kind, input.anniversary)
      : anniversaryText(locale, input.kind, input.anniversary);
  return {
    title: `${input.title}, ${t.when(input.daysUntil)}`,
    body: `${dateLine(locale, input.date, input.lunar)}${label ? `. ${label}.` : "."}${
      input.tasks?.length ? `\n${t.tasks}: ${input.tasks.join("; ")}.` : ""
    }`,
    url: `/events/${input.eventId}`,
    tag: `event-${input.eventId}-${formatSolar(input.date)}`,
    actions: t.actions,
    lang: locale,
  };
}

export function digestMessage(
  kind: "daily" | "weekly",
  items: AgendaItem[],
  periodKey: string,
  locale: NotifyLocale = "vi",
): NotificationMessage | null {
  if (items.length === 0) return null;
  const t = NOTIFY_TEXT[locale];
  const scope = kind === "daily" ? t.today : t.thisWeek;
  const cal = locale === "vi" ? null : calendarText(locale);
  const lines = items.slice(0, 8).map((i) => {
    const raw = cal ? anniversaryText(locale as Locale, i.kind, i.anniversary) : i.label;
    const label = raw ? ` (${raw})` : "";
    const title =
      cal && i.source === "holiday" ? holidayName(locale as Locale, i.ref, i.title) : i.title;
    return `${cal ? cal.solar(i.date, false) : formatSolar(i.date, false)}: ${title}${label}`;
  });
  if (items.length > 8) lines.push(t.more(items.length - 8));
  return {
    title: t.digestTitle(scope, items.length),
    body: lines.join("\n"),
    url: "/dashboard",
    tag: `digest-${kind}-${periodKey}`,
    actions: t.actions,
    lang: locale,
  };
}
