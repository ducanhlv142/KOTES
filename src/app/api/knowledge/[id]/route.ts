import { handle, notFound, requireUserId } from "@/lib/http";
import { getKnowledge } from "@/modules/knowledge/loader";

/** GET — một mục tri thức đầy đủ với nguồn trích dẫn. */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/knowledge/[id]">) => {
  await requireUserId();
  const { id } = await ctx.params;
  const kb = await getKnowledge();
  const entry = kb.entry(id);
  if (!entry) throw notFound("Không có mục này");
  const pack = kb.packOf(id)!;
  return Response.json({
    entry,
    pack: { id: pack.id, version: pack.version, domain: pack.domain, title: pack.title },
    citations: kb.cite(id),
  });
});
