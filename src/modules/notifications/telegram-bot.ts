// Xử lý tin nhắn gửi tới bot. Tách khỏi route để test được.

import { getDayInfo, type SolarDate } from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import type { AgendaItem } from "@/modules/events/agenda";
import { formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";

export interface BotDeps {
  linkUser(userId: string, chatId: string): Promise<void>;
  unlinkChat(chatId: string): Promise<boolean>;
  userForChat(chatId: string): Promise<{ id: string; today: SolarDate } | null>;
  agenda(userId: string, from: SolarDate, to: SolarDate): Promise<AgendaItem[]>;
  verifyCode(code: string): string | null;
}

const HELP =
  "Các lệnh:\n/homnay: ngày âm hôm nay\n/saptoi: 14 ngày tới có gì\n/huy: ngừng nhận lời nhắc ở Telegram";

export async function handleBotText(chatId: string, text: string, deps: BotDeps): Promise<string> {
  const [cmd, arg] = text.trim().split(/\s+/, 2);
  const command = cmd.split("@")[0].toLowerCase();

  if (command === "/start") {
    if (!arg)
      return `Chào bạn! Mở KOTES → Cài đặt → Kết nối Telegram để nhận lời nhắc ở đây.\n\n${HELP}`;
    const userId = deps.verifyCode(arg);
    if (!userId)
      return "Mã kết nối không hợp lệ hoặc đã hết hạn (30 phút). Hãy tạo lại trong Cài đặt.";
    await deps.linkUser(userId, chatId);
    return `Đã kết nối! Lời nhắc chọn kênh Telegram sẽ gửi tới đây.\n\n${HELP}`;
  }
  if (command === "/huy") {
    return (await deps.unlinkChat(chatId))
      ? "Đã ngừng gửi lời nhắc tới Telegram."
      : "Cuộc trò chuyện này chưa kết nối tài khoản nào.";
  }
  const user = await deps.userForChat(chatId);
  if (!user) return "Chưa kết nối tài khoản KOTES. Mở KOTES → Cài đặt → Kết nối Telegram.";
  if (command === "/homnay") {
    const info = getDayInfo(user.today);
    return `${WEEKDAYS[info.weekday]}, ${formatSolar(user.today)}\nÂm lịch: ${formatLunar(info.lunar)} năm ${info.yearCanChi.name}\nNgày ${info.dayCanChi.name}, tiết ${info.solarTerm}`;
  }
  if (command === "/saptoi") {
    const items = (await deps.agenda(user.id, user.today, addDays(user.today, 13))).filter(
      (i) => i.category !== "monthly",
    );
    if (!items.length) return "14 ngày tới không có gì cần nhớ.";
    return items
      .map(
        (i) =>
          `${formatSolar(i.date, false)} (${formatLunar(i.lunar)}): ${i.title}${i.label ? `, ${i.label}` : ""}`,
      )
      .join("\n");
  }
  return HELP;
}
