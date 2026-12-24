import { db } from "@/lib/db";
import { guestAi } from "@/lib/env";
import { isGuestEmail } from "@/lib/guest";
import { HttpError } from "@/lib/http";
import { getProvider, type AIProvider } from "./provider";
import { quotaExceeded } from "./limits";

export { quotaExceeded };

export type AIFeature =
  "parse" | "vision" | "chat" | "suggest" | "greeting" | "gift" | "divination";

/** Kiểm tra AI đã cấu hình, người dùng chưa tắt AI, còn lượt; trả provider để dùng. */
export async function guardAI(userId: string): Promise<AIProvider> {
  const provider = getProvider();
  if (!provider)
    throw new HttpError(503, "Máy chủ chưa cấu hình AI (ANTHROPIC_API_KEY hoặc mô hình cục bộ).");
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { aiEnabled: true, email: true },
  });
  if (!user?.aiEnabled) throw new HttpError(403, "Bạn đã tắt AI trong Cài đặt.");
  if (isGuestEmail(user.email) && !guestAi)
    throw new HttpError(403, "Đăng nhập để dùng trợ lý AI.");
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
