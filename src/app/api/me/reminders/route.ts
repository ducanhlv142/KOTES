import { z } from "zod";
import { handle, parseQuery, requireUserId } from "@/lib/http";
import { upcomingReminders } from "@/modules/reminders/upcoming";

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(400).default(370),
  limit: z.coerce.number().int().min(1).max(300).default(200),
});

/** GET /api/me/reminders?days=370&limit=200 — lời nhắc sắp tới để app tự hẹn giờ trên máy. */
export const GET = handle(async (req: Request) => {
  const userId = await requireUserId();
  return Response.json({ items: await upcomingReminders(userId, parseQuery(req, querySchema)) });
});
