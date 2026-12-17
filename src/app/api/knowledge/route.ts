import type { NextRequest } from "next/server";
import { handle, requireUserId } from "@/lib/http";
import { getKnowledge, searchKnowledge } from "@/modules/knowledge/loader";

/** GET ?q=&pack=&kind=entry|line — tra kho tri thức offline, kèm nguồn. Không có q thì trả danh sách gói. */
export const GET = handle(async (req: NextRequest) => {
  await requireUserId();
  const kb = await getKnowledge();
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").slice(0, 200);
  if (!q) return Response.json({ packs: kb.list() });
  const kind = sp.get("kind");
  const hits = await searchKnowledge(q, {
    limit: Math.min(Number(sp.get("limit")) || 20, 50),
    packId: sp.get("pack") ?? undefined,
    kind: kind === "entry" || kind === "line" ? kind : undefined,
  });
  return Response.json({
    hits: hits.map((h) => ({ ...h, citations: kb.cite(h.id).map((c) => c.text) })),
  });
});
