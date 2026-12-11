import { z } from "zod";
import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { handle, readJson, requireUserId } from "@/lib/http";
import { guardAI, recordUsage } from "@/modules/ai/quota";
import { runChat } from "@/modules/ai/chat";
import { chatDeps } from "@/modules/ai/server";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) }))
    .min(1)
    .max(40)
    .refine((m) => m.at(-1)?.role === "user", "Tin cuối phải là của người dùng"),
});

/** POST { messages } → { reply }. Không lưu lịch sử trên server. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { messages } = await readJson(req, bodySchema);
  const provider = await guardAI(userId);
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const r = await runChat(provider, chatDeps(userId, todayIn(user?.timezone)), messages);
  await recordUsage(userId, "chat", r.usage);
  return Response.json({ reply: r.reply });
});
