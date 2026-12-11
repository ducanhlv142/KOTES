import { db } from "@/lib/db";

export async function divinationEnabled(userId: string): Promise<boolean> {
  const p = await db.divinationProfile.findUnique({ where: { userId }, select: { enabled: true } });
  return p?.enabled ?? true;
}
