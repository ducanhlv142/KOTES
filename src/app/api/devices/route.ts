import { z } from "zod";
import { db } from "@/lib/db";
import { handle, readJson, requireUserId } from "@/lib/http";

const bodySchema = z.object({
  token: z.string().regex(/^(Exponent|Expo)PushToken\[[^\]]+\]$/, "Không phải Expo push token"),
  platform: z.enum(["ios", "android"]),
});

/** POST — app đăng ký nhận thông báo đẩy. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { token, platform } = await readJson(req, bodySchema);
  await db.devicePushToken.upsert({
    where: { token },
    create: { userId, token, platform },
    update: { userId, platform },
  });
  return Response.json({ ok: true }, { status: 201 });
});

export const DELETE = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { token } = await readJson(req, z.object({ token: z.string() }));
  await db.devicePushToken.deleteMany({ where: { token, userId } });
  return new Response(null, { status: 204 });
});
