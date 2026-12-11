import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { forbidden, handle, readJson, requireUserId } from "@/lib/http";
import { canEdit } from "@/modules/events/access";
import { getEvent, getMemberships } from "@/modules/events/service";

const itemsSchema = z
  .array(z.object({ text: z.string().trim().min(1).max(200), done: z.boolean() }))
  .max(50);

/** GET ?year=2026 — checklist chuẩn bị của một lần xảy ra. */
export const GET = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/events/[id]/checklist">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    await getEvent(userId, id);
    const year = Number(new URL(req.url).searchParams.get("year"));
    const row = Number.isInteger(year)
      ? await db.checklist.findUnique({ where: { eventId_year: { eventId: id, year } } })
      : null;
    return Response.json({ items: row ? JSON.parse(row.items) : [] });
  },
);

/** PUT { year, items } — lưu checklist (ai sửa được sự kiện thì sửa được checklist). */
export const PUT = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/events/[id]/checklist">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const event = await getEvent(userId, id);
    if (!canEdit(event, userId, await getMemberships(userId))) throw forbidden();
    const { year, items } = await readJson(
      req,
      z.object({ year: z.number().int().min(1900).max(2100), items: itemsSchema }),
    );
    await db.checklist.upsert({
      where: { eventId_year: { eventId: id, year } },
      create: { eventId: id, year, items: JSON.stringify(items) },
      update: { items: JSON.stringify(items) },
    });
    return Response.json({ items });
  },
);
