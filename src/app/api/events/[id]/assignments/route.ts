import type { NextRequest } from "next/server";
import { z } from "zod";
import { handle, readJson, requireUserId } from "@/lib/http";
import { addAssignment, listAssignments } from "@/modules/events/assignments";

/** GET ?year=2026 — phân công cho lần xảy ra năm đó. */
export const GET = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/events/[id]/assignments">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const year = z.coerce
      .number()
      .int()
      .min(1900)
      .max(2100)
      .parse(new URL(req.url).searchParams.get("year"));
    return Response.json({ assignments: await listAssignments(userId, id, year) });
  },
);

const bodySchema = z.object({
  assigneeId: z.string().min(1),
  task: z.string().trim().min(1, "Cần nội dung việc").max(200),
  /** null = mọi năm */
  year: z.number().int().min(1900).max(2100).nullable(),
});

export const POST = handle(
  async (req: NextRequest, ctx: RouteContext<"/api/events/[id]/assignments">) => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const b = await readJson(req, bodySchema);
    return Response.json(
      { assignment: await addAssignment(userId, id, b.assigneeId, b.task, b.year) },
      { status: 201 },
    );
  },
);
