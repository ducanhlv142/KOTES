import { z } from "zod";
import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { handle, readJson, requireUserId } from "@/lib/http";
import { guardAI, recordUsage } from "@/modules/ai/quota";
import { parseEventText } from "@/modules/ai/parse";

/** POST { text } → bản nháp sự kiện để điền vào form (người dùng vẫn xác nhận trước khi lưu). */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { text } = await readJson(req, z.object({ text: z.string().trim().min(3).max(1000) }));
  const provider = await guardAI(userId);
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const r = await parseEventText(provider, text, todayIn(user?.timezone));
  await recordUsage(userId, "parse", r.usage);
  return Response.json({
    draft: r.draft,
    valid: r.valid !== null,
    issues: r.issues,
    questions: r.questions,
  });
});
