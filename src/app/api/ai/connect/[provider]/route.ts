import { cookies, headers } from "next/headers";
import { env } from "@/lib/env";
import { requireUserId } from "@/lib/http";
import { seal } from "@/lib/secret-box";
import { cookieOptions } from "@/lib/session-cookie";
import { OPENROUTER_URL, OPENAI_AUTH_URL } from "@/modules/ai/accounts/catalog";
import { chatgptClient } from "@/modules/ai/accounts/service";
import {
  canReturn,
  CHATGPT_REGISTER,
  chatgptUrl,
  hostIdOf,
  isThisMachine,
  newPending,
  openRouterUrl,
  originOf,
  PENDING_COOKIE,
  PENDING_PURPOSE,
  PENDING_SECONDS,
} from "@/modules/ai/accounts/oauth";

const to = (location: string) => new Response(null, { status: 303, headers: { location } });

/** GET — chuyển sang trang đăng nhập của hãng AI. */
export async function GET(_: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  if (provider !== "openrouter" && provider !== "chatgpt")
    return new Response(null, { status: 404 });
  const userId = await requireUserId().catch(() => null);
  if (!userId) return to("/signin?next=/settings");
  const h = await headers();
  const origin = originOf(h);
  if (!canReturn(origin)) return to("/settings?ai=https#ai");

  let pending, url;
  if (provider === "openrouter") {
    const redirectUri = new URL("/api/ai/connect/openrouter/callback", origin).toString();
    pending = newPending({ provider, userId, redirectUri, clientId: "" });
    url = openRouterUrl(OPENROUTER_URL, pending);
  } else {
    // OpenAI chỉ cho dự án cá nhân nối gói ChatGPT khi chạy ngay trên máy của người dùng.
    if (!isThisMachine(h)) return to("/settings?ai=local#ai");
    const redirectUri = `http://127.0.0.1:${origin.port || 80}/auth/callback`;
    const clientId = (await chatgptClient(userId)) ?? CHATGPT_REGISTER;
    // Trang quay về nằm ở 127.0.0.1; chữ đầu của state nhớ người dùng đang mở localhost hay 127.0.0.1.
    const prefix = origin.hostname === "localhost" ? "l" : "i";
    pending = newPending({ provider, userId, redirectUri, clientId }, prefix);
    url = chatgptUrl(OPENAI_AUTH_URL, pending, hostIdOf(env.AUTH_SECRET ?? ""));
  }
  (await cookies()).set(
    PENDING_COOKIE,
    seal(pending, PENDING_PURPOSE),
    cookieOptions(PENDING_SECONDS),
  );
  return to(url);
}
