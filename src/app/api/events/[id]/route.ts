import type { NextRequest } from "next/server";
import { handle, readJson, requireUserId } from "@/lib/http";
import { eventPatchSchema } from "@/modules/events/schema";
import { deleteEvent, getEvent, updateEvent } from "@/modules/events/service";

export const GET = handle(async (_req: NextRequest, ctx: RouteContext<"/api/events/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  return Response.json({ event: await getEvent(userId, id) });
});

export const PATCH = handle(async (req: NextRequest, ctx: RouteContext<"/api/events/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const patch = await readJson(req, eventPatchSchema);
  return Response.json({ event: await updateEvent(userId, id, patch) });
});

export const DELETE = handle(async (_req: NextRequest, ctx: RouteContext<"/api/events/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  await deleteEvent(userId, id);
  return new Response(null, { status: 204 });
});
