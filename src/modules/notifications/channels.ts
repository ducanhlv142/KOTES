// Gửi thông báo qua từng kênh. Lỗi vĩnh viễn (không có thiết bị, chưa cấu hình) thì không thử lại.

import { isGuestEmail } from "@/lib/guest";
import * as webpush from "web-push";
import nodemailer, { type Transporter } from "nodemailer";
import { db } from "@/lib/db";
import { env, pushConfigured } from "@/lib/env";
import type { Channel } from "@/modules/events/schema";
import type { NotificationMessage } from "./message";
import { sendTelegramText } from "./telegram";
import { sendExpo } from "./expo";
import { androidChannel, isSoundId, soundFile, type SoundId } from "@/core/sounds";

export class PermanentSendError extends Error {}

export interface SendContext {
  userId: string;
  email: string | null;
  /** id bản ghi dispatch, gắn vào push để nút "Để sau"/"Đã chuẩn bị" gọi lại API. */
  dispatchId?: string;
}

if (pushConfigured) {
  try {
    webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  } catch (err) {
    // Khóa dán thiếu ký tự: chỉ mất thông báo đẩy, đừng làm sập mọi trang có gửi thông báo.
    console.error(
      `[KOTES] Khóa VAPID trong .env không hợp lệ, thông báo đẩy sẽ không gửi được: ${(err as Error).message}`,
    );
  }
}

/** Âm thanh cho app iOS/Android: iOS đọc tên file, Android đọc kênh. */
export function expoSound(id: SoundId | undefined): { sound: string; channelId: string } {
  const s = id && isSoundId(id) ? id : "default";
  return { sound: soundFile(s) ?? "default", channelId: androidChannel(s) };
}

/** Thông báo đẩy tới mọi thiết bị: trình duyệt (Web Push) và app iOS/Android (Expo). */
export async function sendPush(ctx: SendContext, msg: NotificationMessage): Promise<void> {
  const [subs, devices] = await Promise.all([
    pushConfigured
      ? db.pushSubscription.findMany({ where: { userId: ctx.userId } })
      : Promise.resolve([]),
    db.devicePushToken.findMany({ where: { userId: ctx.userId } }),
  ]);
  if (subs.length === 0 && devices.length === 0) {
    throw new PermanentSendError(
      pushConfigured
        ? "Chưa bật thông báo trên thiết bị nào"
        : "Chưa cấu hình VAPID và chưa có app nào đăng ký",
    );
  }
  const payload = JSON.stringify({ ...msg, dispatchId: ctx.dispatchId });
  let delivered = 0;
  const errors: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload,
          { TTL: 24 * 3600, urgency: "high" },
        );
        delivered++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410: thiết bị đã hủy đăng ký → xóa.
        if (status === 404 || status === 410)
          await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        else errors.push(String(status ?? (err as Error).message));
      }
    }),
  );
  if (devices.length) {
    try {
      const tickets = await sendExpo(
        devices.map((d) => ({
          to: d.token,
          title: msg.title,
          body: msg.body,
          ...expoSound(msg.sound),
          data: { url: msg.url, dispatchId: ctx.dispatchId },
          ...(ctx.dispatchId ? { categoryId: "reminder" } : {}),
        })),
        env.EXPO_ACCESS_TOKEN,
      );
      for (const [i, t] of tickets.entries()) {
        if (t.status === "ok") delivered++;
        else if (t.details?.error === "DeviceNotRegistered")
          await db.devicePushToken.delete({ where: { id: devices[i].id } }).catch(() => {});
        else errors.push(t.details?.error ?? t.message ?? "expo");
      }
    } catch (err) {
      errors.push((err as Error).message);
    }
  }
  if (delivered === 0) {
    if (errors.length === 0) throw new PermanentSendError("Mọi thiết bị đã hủy đăng ký thông báo");
    throw new Error(`Push lỗi: ${errors.join(", ")}`);
  }
}

let transport: Transporter | null = null;

export async function sendEmail(ctx: SendContext, msg: NotificationMessage): Promise<void> {
  if (!ctx.email || isGuestEmail(ctx.email))
    throw new PermanentSendError("Tài khoản không có email");
  const link = new URL(msg.url, env.AUTH_URL).toString();
  if (!env.EMAIL_SERVER) {
    if (process.env.NODE_ENV === "production")
      throw new PermanentSendError("Chưa cấu hình EMAIL_SERVER");
    console.log(`[KOTES dev] Email tới ${ctx.email}: ${msg.title}\n${msg.body}\n${link}`);
    return;
  }
  transport ??= nodemailer.createTransport(env.EMAIL_SERVER);
  await transport.sendMail({
    from: env.EMAIL_FROM,
    to: ctx.email,
    subject: msg.title,
    text: `${msg.body}\n\n${msg.actions?.open ?? "Xem trong KOTES"}: ${link}`,
  });
}

export async function send(
  channel: Channel,
  ctx: SendContext,
  msg: NotificationMessage,
): Promise<void> {
  switch (channel) {
    case "push":
      return sendPush(ctx, msg);
    case "email":
      return sendEmail(ctx, msg);
    case "telegram":
      return sendTelegram(ctx, msg);
  }
}

export async function sendTelegram(ctx: SendContext, msg: NotificationMessage): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN) throw new PermanentSendError("Chưa cấu hình Telegram");
  const link = await db.telegramLink.findUnique({ where: { userId: ctx.userId } });
  if (!link) throw new PermanentSendError("Chưa kết nối Telegram");
  try {
    await sendTelegramText(
      link.chatId,
      `${msg.title}\n${msg.body}\n${new URL(msg.url, env.AUTH_URL)}`,
    );
  } catch (err) {
    // 403: người dùng đã chặn bot → gỡ liên kết, không thử lại.
    if ((err as { code?: number }).code === 403) {
      await db.telegramLink.delete({ where: { userId: ctx.userId } }).catch(() => {});
      throw new PermanentSendError("Người dùng đã chặn bot Telegram");
    }
    throw err;
  }
}
