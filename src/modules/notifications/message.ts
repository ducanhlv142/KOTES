// Nội dung thông báo (dùng chung cho push, email, Telegram).

import { solarToJd, type LunarDate, type SolarDate } from "@/core/lunar";
import { anniversaryLabel, type AgendaItem } from "@/modules/events/agenda";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import type { SoundId } from "@/core/sounds";
import { anniversaryText, calendarText, holidayName, isLocale, type Locale } from "@/core/i18n";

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

/** Thông báo gửi theo ngôn ngữ người nhận (User.locale), đủ 5 ngôn ngữ như giao diện. */
export type NotifyLocale = Locale;
export const notifyLocale = (l: string | null | undefined): NotifyLocale =>
  isLocale(l) ? l : "vi";

interface NotifyText {
  when(days: number): string;
  /** Ghép tên với thời điểm: "Giỗ ông, ngày mai" / "爷爷忌日，明天". */
  title(name: string, when: string): string;
  /** Dấu kết câu: ". " giữa các câu tiếng Việt/Anh, "。" cho tiếng Trung/Nhật. */
  stop: string;
  colon: string;
  listSep: string;
  tasks: string;
  today: string;
  thisWeek: string;
  digestTitle(scope: string, n: number): string;
  more(n: number): string;
  actions: { snooze: string; done: string; open: string };
  testTitle: string;
  testBody: string;
}

export const NOTIFY_TEXT: Record<NotifyLocale, NotifyText> = {
  vi: {
    when: (days) =>
      days <= 0
        ? "hôm nay"
        : days === 1
          ? "ngày mai"
          : days === 2
            ? "ngày kia"
            : `còn ${days} ngày`,
    title: (name, when) => `${name}, ${when}`,
    stop: ". ",
    colon: ": ",
    listSep: "; ",
    tasks: "Phần việc của bạn",
    today: "Hôm nay",
    thisWeek: "Tuần này",
    digestTitle: (scope, n) => `${scope} có ${n} ngày cần nhớ`,
    more: (n) => `và ${n} mục khác`,
    actions: { snooze: "Nhắc lại sau 1 giờ", done: "Đã chuẩn bị xong", open: "Xem trong KOTES" },
    testTitle: "KOTES đã bật thông báo",
    testBody: "Bạn sẽ nhận lời nhắc giỗ, sinh nhật và ngày lễ ở đây.",
  },
  en: {
    when: (days) => (days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`),
    title: (name, when) => `${name}, ${when}`,
    stop: ". ",
    colon: ": ",
    listSep: "; ",
    tasks: "Your tasks",
    today: "Today",
    thisWeek: "This week",
    digestTitle: (scope, n) => `${scope}: ${n} ${n === 1 ? "day" : "days"} to remember`,
    more: (n) => `and ${n} more`,
    actions: { snooze: "Remind me in 1 hour", done: "All prepared", open: "Open in KOTES" },
    testTitle: "KOTES notifications are on",
    testBody: "You'll get reminders for anniversaries, birthdays and holidays here.",
  },
  zh: {
    when: (days) =>
      days <= 0 ? "今天" : days === 1 ? "明天" : days === 2 ? "后天" : `还有${days}天`,
    title: (name, when) => `${name}，${when}`,
    stop: "。",
    colon: "：",
    listSep: "；",
    tasks: "你的分工",
    today: "今天",
    thisWeek: "本周",
    digestTitle: (scope, n) => `${scope}有${n}个需要记住的日子`,
    more: (n) => `还有${n}项`,
    actions: { snooze: "1小时后再提醒", done: "已准备好", open: "在 KOTES 中查看" },
    testTitle: "KOTES 通知已开启",
    testBody: "忌日、生日和节日的提醒会显示在这里。",
  },
  ja: {
    when: (days) =>
      days <= 0 ? "今日" : days === 1 ? "明日" : days === 2 ? "明後日" : `あと${days}日`,
    title: (name, when) => `${name}（${when}）`,
    stop: "。",
    colon: "：",
    listSep: "、",
    tasks: "あなたの担当",
    today: "今日",
    thisWeek: "今週",
    digestTitle: (scope, n) => `${scope}の大切な日は${n}件`,
    more: (n) => `ほか${n}件`,
    actions: { snooze: "1時間後に再通知", done: "準備完了", open: "KOTES で見る" },
    testTitle: "KOTES の通知をオンにしました",
    testBody: "命日、誕生日、祝祭日のリマインダーがここに届きます。",
  },
  ko: {
    when: (days) =>
      days <= 0 ? "오늘" : days === 1 ? "내일" : days === 2 ? "모레" : `${days}일 남음`,
    title: (name, when) => `${name}, ${when}`,
    stop: ". ",
    colon: ": ",
    listSep: "; ",
    tasks: "내 담당",
    today: "오늘",
    thisWeek: "이번 주",
    digestTitle: (scope, n) => `${scope} 기억할 날 ${n}일`,
    more: (n) => `외 ${n}건`,
    actions: { snooze: "1시간 뒤 다시 알림", done: "준비 완료", open: "KOTES에서 보기" },
    testTitle: "KOTES 알림을 켰습니다",
    testBody: "기일, 생일, 명절 알림이 여기로 옵니다.",
  },
};

/** Ghép các câu theo dấu câu của từng tiếng, kết thúc bằng dấu chấm. */
export function sentences(locale: NotifyLocale, parts: (string | null | undefined)[]): string {
  const stop = NOTIFY_TEXT[locale].stop;
  return parts.filter(Boolean).join(stop) + stop.trim();
}

/** "Thứ bảy, 20/12/2026 (mùng 1 tháng Mười một âm lịch)" / "星期六，2026/12/20（农历冬月初一）". */
export function dateLine(locale: NotifyLocale, date: SolarDate, lunar: LunarDate): string {
  if (locale === "vi") {
    const weekday = WEEKDAYS[(solarToJd(date) + 1) % 7];
    return `${weekday}, ${formatSolar(date)} (${formatLunar(lunar)} âm lịch)`;
  }
  const cal = calendarText(locale);
  const wd = cal.weekdays[(solarToJd(date) + 1) % 7];
  if (locale === "zh") return `${wd}，${cal.solar(date)}（${cal.lunarLabeled(lunar)}）`;
  if (locale === "ja") return `${wd}、${cal.solar(date)}（${cal.lunarLabeled(lunar)}）`;
  return `${wd}, ${cal.solar(date)} (${cal.lunarLabeled(lunar)})`;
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
  const tasks = input.tasks?.length
    ? `\n${sentences(locale, [`${t.tasks}${t.colon}${input.tasks.join(t.listSep)}`])}`
    : "";
  return {
    title: t.title(input.title, t.when(input.daysUntil)),
    body: `${sentences(locale, [dateLine(locale, input.date, input.lunar), label])}${tasks}`,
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
    const raw = cal ? anniversaryText(locale, i.kind, i.anniversary) : i.label;
    const label = raw ? (locale === "zh" || locale === "ja" ? `（${raw}）` : ` (${raw})`) : "";
    const title = cal && i.source === "holiday" ? holidayName(locale, i.ref, i.title) : i.title;
    return `${cal ? cal.solar(i.date, false) : formatSolar(i.date, false)}${t.colon}${title}${label}`;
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
