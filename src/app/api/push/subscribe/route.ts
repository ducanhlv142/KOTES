import { z } from "zod";
import { db } from "@/lib/db";
import { handle, readJson, requireUserId } from "@/lib/http";

const subSchema = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({ p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(200) }),
});

/** POST: lưu đăng ký push của thiết bị này (gán lại cho người dùng hiện tại nếu đã có). */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const sub = await readJson(req, subSchema);
  const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: {
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent,
    },
    update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent },
  });
  return Response.json({ ok: true }, { status: 201 });
});

/** DELETE: tắt thông báo trên thiết bị này. */
export const DELETE = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { endpoint } = await readJson(req, z.object({ endpoint: z.string() }));
  await db.pushSubscription.deleteMany({ where: { endpoint, userId } });
  return new Response(null, { status: 204 });
});
