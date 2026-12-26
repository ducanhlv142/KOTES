import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/http";
import { unseal } from "@/lib/secret-box";
import {
  matches,
  PENDING_COOKIE,
  PENDING_PURPOSE,
  type Pending,
} from "@/modules/ai/accounts/oauth";
import { finishChatgpt, finishOpenRouter } from "@/modules/ai/accounts/service";

const back = (result: string) =>
  new Response(null, { status: 303, headers: { location: `/settings?ai=${result}#ai` } });

/** GET — hãng AI trả người dùng về sau khi đăng nhập. */
export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const userId = await requireUserId().catch(() => null);
  if (!userId) return new Response(null, { status: 303, headers: { location: "/signin" } });
  const jar = await cookies();
  const pending = unseal<Pending>(jar.get(PENDING_COOKIE)?.value, PENDING_PURPOSE);
  jar.delete(PENDING_COOKIE);
  const q = new URL(req.url).searchParams;
  const code = q.get("code");
  if (!code) return back("denied");
  if (!matches(pending, { provider, userId, state: q.get("state") })) return back("retry");
  try {
    if (pending.provider === "openrouter") await finishOpenRouter(pending, code);
    else if ((await finishChatgpt(pending, { code, clientId: q.get("client_id") })) === "no-plan")
      return back("plan");
  } catch (err) {
    console.error(`Nối ${provider} không được:`, (err as Error).message);
    return back("error");
  }
  revalidatePath("/", "layout");
  return back("ok");
}
