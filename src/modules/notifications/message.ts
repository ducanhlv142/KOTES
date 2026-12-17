// Nội dung thông báo (dùng chung cho push, email, Telegram).

import { solarToJd, type LunarDate, type SolarDate } from "@/core/lunar";
import { anniversaryLabel, type AgendaItem } from "@/modules/events/agenda";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import type { SoundId } from "@/core/sounds";

export interface NotificationMessage {
  title: string;
  body: string;
  /** Đường dẫn trong app khi bấm vào thông báo. */
  url: string;
  /** Gộp thông báo trùng trên máy (cùng sự kiện, cùng lần). */
  tag: string;
  /** Âm thanh trên app điện thoại; trình duyệt bỏ qua (không đổi được tiếng). */
  sound?: SoundId;
}

function whenText(days: number): string {
  if (days <= 0) return "hôm nay";
  if (days === 1) return "ngày mai";
  if (days === 2) return "ngày kia";
  return `còn ${days} ngày`;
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
}): NotificationMessage {
  const weekday = WEEKDAYS[(solarToJd(input.date) + 1) % 7];
  const label = anniversaryLabel(input.kind, input.anniversary);
  return {
    title: `${input.title}, ${whenText(input.daysUntil)}`,
    body: `${weekday}, ${formatSolar(input.date)} (${formatLunar(input.lunar)} âm lịch)${label ? `. ${label}.` : "."}${
      input.tasks?.length ? `\nPhần việc của bạn: ${input.tasks.join("; ")}.` : ""
    }`,
    url: `/events/${input.eventId}`,
    tag: `event-${input.eventId}-${formatSolar(input.date)}`,
  };
}

export function digestMessage(
  kind: "daily" | "weekly",
  items: AgendaItem[],
  periodKey: string,
): NotificationMessage | null {
  if (items.length === 0) return null;
  const scope = kind === "daily" ? "Hôm nay" : "Tuần này";
  const lines = items.slice(0, 8).map((i) => {
    const label = i.label ? ` (${i.label})` : "";
    return `${formatSolar(i.date, false)}: ${i.title}${label}`;
  });
  if (items.length > 8) lines.push(`và ${items.length - 8} mục khác`);
  return {
    title: `${scope} có ${items.length} ngày cần nhớ`,
    body: lines.join("\n"),
    url: "/dashboard",
    tag: `digest-${kind}-${periodKey}`,
  };
}
