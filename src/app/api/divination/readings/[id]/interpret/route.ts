import type { NextRequest } from "next/server";
import { z } from "zod";
import { handle, readJson, requireUserId } from "@/lib/http";
import { interpretReading } from "@/modules/divination/service";

/** POST { question? } — diễn giải một lần xem đã lưu: AI nếu có, không thì bản soạn sẵn. */
export const POST = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/divination/readings/[id]/interpret">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const { question } = await readJson(
      req,
      z.object({ question: z.string().max(2000).optional() }),
    );
    const r = await interpretReading(userId, id, { question });
    return Response.json({ aiText: r.text, offline: r.offline });
  },
);
