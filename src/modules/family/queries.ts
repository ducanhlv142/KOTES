import { db } from "@/lib/db";

/** Nhóm mà người dùng được thêm sự kiện/người thân (owner hoặc editor). */
export async function writableFamilies(userId: string) {
  const rows = await db.familyMember.findMany({
    where: { userId, role: { in: ["owner", "editor"] } },
    include: { family: { select: { id: true, name: true } } },
  });
  return rows.map((r) => r.family);
}
