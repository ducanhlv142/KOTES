import type { NextRequest } from "next/server";
import { z } from "zod";
import { handle, readJson, requireUserId } from "@/lib/http";
import { deleteAssignment, setAssignmentDone } from "@/modules/events/assignments";

export const PATCH = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/assignments/[id]">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const { done } = await readJson(req, z.object({ done: z.boolean() }));
    await setAssignmentDone(userId, id, done);
    return Response.json({ ok: true });
  },
);

export const DELETE = handle(
  async (_req: NextRequest, ctx: RouteContext<"/api/assignments/[id]">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    await deleteAssignment(userId, id);
    return new Response(null, { status: 204 });
  },
);
