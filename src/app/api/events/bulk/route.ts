import { z } from "zod";
import { handle, readJson, requireUserId } from "@/lib/http";
import { eventInputSchema } from "@/modules/events/schema";
import { createEvent } from "@/modules/events/service";

/** POST { events } — tạo nhiều sự kiện (sau khi người dùng duyệt bản xem trước). Validate lại từng cái. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { events } = await readJson(
    req,
    z.object({ events: z.array(z.unknown()).min(1).max(500) }),
  );
  let created = 0;
  const failed: { index: number; error: string }[] = [];
  for (const [index, raw] of events.entries()) {
    const r = eventInputSchema.safeParse(raw);
    if (!r.success) {
      failed.push({ index, error: r.error.issues[0].message });
      continue;
    }
    try {
      await createEvent(userId, r.data);
      created++;
    } catch (err) {
      failed.push({ index, error: (err as Error).message });
    }
  }
  return Response.json({ created, failed });
});
