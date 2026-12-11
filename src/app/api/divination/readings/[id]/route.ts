import type { NextRequest } from "next/server";
import { handle, requireUserId } from "@/lib/http";
import { deleteReading } from "@/modules/divination/service";

export const DELETE = handle(
  async (_req: NextRequest, ctx: RouteContext<"/api/divination/readings/[id]">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    await deleteReading(userId, id);
    return new Response(null, { status: 204 });
  },
);
