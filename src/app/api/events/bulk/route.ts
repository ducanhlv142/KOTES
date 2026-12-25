import { z } from "zod";
import { handle, readJson, requireUserId } from "@/lib/http";
import { eventInputSchema } from "@/modules/events/schema";
import { sameKey } from "@/modules/interop/transfer";
import { createEvent, listEvents } from "@/modules/events/service";

/**
 * POST { events, skipDuplicates? } — tạo nhiều sự kiện (sau khi người dùng duyệt bản xem trước, hoặc app
 * điện thoại chuyển sổ trên máy lên tài khoản). Validate lại từng cái. skipDuplicates: bỏ qua sự kiện đã
 * có cùng tên, cùng ngày, để gửi lại sau khi rớt mạng không bị nhân đôi.
 */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { events, skipDuplicates } = await readJson(
    req,
    z.object({
      events: z.array(z.unknown()).min(1).max(500),
      skipDuplicates: z.boolean().default(false),
    }),
  );
  let created = 0;
  let skipped = 0;
  const seen = new Set(skipDuplicates ? (await listEvents(userId)).map(sameKey) : []);
  const failed: { index: number; error: string }[] = [];
  for (const [index, raw] of events.entries()) {
    const r = eventInputSchema.safeParse(raw);
    if (!r.success) {
      failed.push({ index, error: r.error.issues[0].message });
      continue;
    }
    if (skipDuplicates && seen.has(sameKey(r.data))) {
      skipped++;
      continue;
    }
    try {
      await createEvent(userId, r.data);
      created++;
      if (skipDuplicates) seen.add(sameKey(r.data));
    } catch (err) {
      failed.push({ index, error: (err as Error).message });
    }
  }
  return Response.json({ created, skipped, failed });
});
