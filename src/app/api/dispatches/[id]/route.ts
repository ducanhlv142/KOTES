import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { handle, notFound, readJson, requireUserId } from "@/lib/http";

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("snooze"),
    minutes: z
      .number()
      .int()
      .min(5)
      .max(24 * 60)
      .default(60),
  }),
  z.object({ action: z.literal("done") }),
]);

/**
 * POST /api/dispatches/:id — nút trên thông báo.
 * snooze: nhắc lại sau N phút. done: "Đã chuẩn bị xong", ngừng nhắc lần xảy ra này ở mọi kênh.
 */
export const POST = handle(async (req: NextRequest, ctx: RouteContext<"/api/dispatches/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const body = await readJson(req, bodySchema);
  const d = await db.reminderDispatch.findUnique({
    where: { id },
    include: { rule: { select: { eventId: true } } },
  });
  if (!d || d.userId !== userId) throw notFound("Không tìm thấy lời nhắc");

  if (body.action === "snooze") {
    const until = new Date(Date.now() + body.minutes * 60_000);
    await db.reminderDispatch.update({
      where: { id },
      data: { status: "snoozed", snoozedUntil: until, nextAttemptAt: until },
    });
    return Response.json({ ok: true, snoozedUntil: until });
  }

  // Bản ghi này thành dấu "done": worker sẽ không tạo lời nhắc mới cho lần xảy ra này.
  // Các lời nhắc đang chờ (mọi kênh, mọi mốc) của cùng sự kiện, cùng lần cũng dừng.
  await db.$transaction([
    db.reminderDispatch.update({ where: { id }, data: { status: "done", nextAttemptAt: null } }),
    db.reminderDispatch.updateMany({
      where: {
        userId,
        occurrenceDate: d.occurrenceDate,
        status: { in: ["pending", "snoozed"] },
        rule: { eventId: d.rule.eventId },
      },
      data: { status: "done", nextAttemptAt: null },
    }),
  ]);
  return Response.json({ ok: true });
});
