import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { todayIn } from "@/lib/dates";
import { getAgenda } from "@/modules/events/service";
import { handleBotText } from "@/modules/notifications/telegram-bot";
import { verifyLinkCode } from "@/modules/notifications/telegram-link";
import { sendTelegramText } from "@/modules/notifications/telegram";

function secretOk(header: string | null): boolean {
  if (!env.TELEGRAM_WEBHOOK_SECRET || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(env.TELEGRAM_WEBHOOK_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Webhook Telegram. Luôn trả 200 để Telegram không gửi lại; lỗi chỉ ghi log. */
export async function POST(req: Request) {
  if (!secretOk(req.headers.get("x-telegram-bot-api-secret-token")))
    return new Response("Forbidden", { status: 403 });
  const update = (await req.json().catch(() => null)) as {
    message?: { chat?: { id?: number; type?: string }; text?: string };
  } | null;
  const chat = update?.message?.chat;
  const text = update?.message?.text;
  // Chỉ nhận chat riêng với bot, tránh lộ lịch trong nhóm Telegram.
  if (!chat?.id || chat.type !== "private" || !text) return new Response("ok");
  const chatId = String(chat.id);
  try {
    const reply = await handleBotText(chatId, text, {
      verifyCode: (code) => (env.AUTH_SECRET ? verifyLinkCode(code, env.AUTH_SECRET) : null),
      linkUser: async (userId, cid) => {
        await db.telegramLink.deleteMany({ where: { OR: [{ userId }, { chatId: cid }] } });
        await db.telegramLink.create({ data: { userId, chatId: cid } });
      },
      unlinkChat: async (cid) =>
        (await db.telegramLink.deleteMany({ where: { chatId: cid } })).count > 0,
      userForChat: async (cid) => {
        const link = await db.telegramLink.findUnique({
          where: { chatId: cid },
          include: { user: { select: { id: true, timezone: true } } },
        });
        return link ? { id: link.user.id, today: todayIn(link.user.timezone) } : null;
      },
      agenda: (userId, from, to) => getAgenda(userId, from, to),
    });
    await sendTelegramText(chatId, reply);
  } catch (err) {
    console.error("[telegram]", err);
  }
  return new Response("ok");
}
