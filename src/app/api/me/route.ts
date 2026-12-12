import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { handle, requireUserId } from "@/lib/http";
import { aiConfigured } from "@/lib/env";

/** GET — thông tin người dùng cho app. */
export const GET = handle(async () => {
  const id = await requireUserId();
  const u = await db.user.findUniqueOrThrow({
    where: { id },
    select: { id: true, email: true, name: true, timezone: true, aiEnabled: true },
  });
  return Response.json({
    user: { ...u, ai: aiConfigured && u.aiEnabled },
    today: todayIn(u.timezone),
  });
});
