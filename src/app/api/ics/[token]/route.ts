import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { todayIn } from "@/lib/dates";
import { addDays } from "@/core/recurrence";
import { getAgenda } from "@/modules/events/service";
import { buildIcs } from "@/modules/interop/ics";

/**
 * GET /api/ics/:token[.ics]?holidays=1 — lịch để Google/Apple Calendar đăng ký theo dõi.
 * Không cần đăng nhập; token bí mật, thu hồi được trong Cài đặt.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/ics/[token]">) {
  const { token } = await ctx.params;
  const row = await db.icsToken.findUnique({
    where: { token: token.replace(/\.ics$/, "") },
    include: { user: { select: { id: true, timezone: true } } },
  });
  if (!row) return new Response("Not found", { status: 404 });
  const today = todayIn(row.user.timezone);
  const holidays = new URL(req.url).searchParams.get("holidays") === "1";
  const items = (
    await getAgenda(row.user.id, addDays(today, -30), addDays(today, 730), { holidays })
  ).filter((i) => i.category !== "monthly");
  const body = buildIcs(items, { name: "KOTES", host: new URL(env.AUTH_URL).host });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": 'inline; filename="kotes.ics"',
    },
  });
}
