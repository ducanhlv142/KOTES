import { db } from "@/lib/db";
import { aiConfigured, guestAi } from "@/lib/env";
import { isGuestEmail } from "@/lib/guest";
import { HttpError } from "@/lib/http";
import { activeConnection, ownProvider } from "./accounts/service";
import { getProvider, type AIProvider } from "./provider";
import { quotaExceeded } from "./limits";

export { quotaExceeded };

export type AIFeature =
  "parse" | "vision" | "chat" | "suggest" | "greeting" | "gift" | "divination";

/** Người này dùng được AI không: đã tự nối tài khoản AI, hoặc máy chủ có sẵn và cho phép. */
export async function canUseAI(u: { id: string; email: string; aiEnabled: boolean }) {
  if (!u.aiEnabled) return false;
  if (aiConfigured && (guestAi || !isGuestEmail(u.email))) return true;
  return Boolean(await activeConnection(u.id));
}

/**
 * Trả về provider để dùng. Ai đã nối tài khoản AI riêng thì dùng tài khoản đó, hãng AI tự tính
 * hạn mức; còn lại dùng AI của máy chủ, có giới hạn lượt vì tiền là của chủ máy chủ.
 */
export async function guardAI(userId: string): Promise<AIProvider> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { aiEnabled: true, email: true },
  });
  if (!user?.aiEnabled) throw new HttpError(403, "Bạn đã tắt AI trong Cài đặt.");
  const own = await ownProvider(userId);
  if (own) return own;
  const provider = getProvider();
  if (!provider) throw new HttpError(503, "Chưa có AI. Vào Cài đặt, mục AI để đăng nhập.");
  if (isGuestEmail(user.email) && !guestAi)
    throw new HttpError(403, "Vào Cài đặt, mục AI để đăng nhập AI của bạn.");
  const now = Date.now();
  const [hour, day] = await Promise.all([
    db.aIUsage.count({ where: { userId, createdAt: { gte: new Date(now - 3600_000) } } }),
    db.aIUsage.count({ where: { userId, createdAt: { gte: new Date(now - 86_400_000) } } }),
  ]);
  const msg = quotaExceeded({ hour, day });
  if (msg) throw new HttpError(429, msg);
  return provider;
}

export async function recordUsage(
  userId: string,
  feature: AIFeature,
  usage: { input: number; output: number },
) {
  await db.aIUsage.create({
    data: { userId, feature, tokensIn: usage.input, tokensOut: usage.output },
  });
}
