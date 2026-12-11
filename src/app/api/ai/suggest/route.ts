import { z } from "zod";
import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { handle, readJson, requireUserId } from "@/lib/http";
import { guardAI, recordUsage } from "@/modules/ai/quota";
import { suggestChecklist, suggestGifts, suggestGreetings } from "@/modules/ai/suggest";
import { eventContext } from "@/modules/ai/server";
import { getEvent } from "@/modules/events/service";

const bodySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("checklist"), eventId: z.string() }),
  z.object({
    type: z.literal("greeting"),
    eventId: z.string(),
    tone: z.enum(["trang_trong", "than_mat", "hai_huoc"]).default("than_mat"),
  }),
  z.object({
    type: z.literal("gift"),
    eventId: z.string(),
    recipient: z.string().trim().min(1).max(200),
    budget: z.string().trim().min(1).max(100),
  }),
]);

/** POST — gợi ý chuẩn bị / lời nhắn / quà cho một sự kiện của người dùng. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const body = await readJson(req, bodySchema);
  const event = await getEvent(userId, body.eventId); // kiểm tra quyền xem
  const provider = await guardAI(userId);
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const ctx = eventContext(event, todayIn(user?.timezone));

  if (body.type === "checklist") {
    const r = await suggestChecklist(provider, ctx);
    await recordUsage(userId, "suggest", r.usage);
    return Response.json({ items: r.items, note: r.note, year: ctx.occurrenceYear });
  }
  if (body.type === "greeting") {
    const r = await suggestGreetings(provider, ctx, body.tone);
    await recordUsage(userId, "greeting", r.usage);
    return Response.json({ variants: r.variants });
  }
  const r = await suggestGifts(provider, ctx, body.recipient, body.budget);
  await recordUsage(userId, "gift", r.usage);
  return Response.json({ ideas: r.ideas });
});
