import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { handle, requireUserId } from "@/lib/http";
import { aiConfigured, guestAi } from "@/lib/env";
import { isGuestEmail } from "@/lib/guest";
import { z } from "zod";
import { LOCALES } from "@/core/i18n";

/** GET — thông tin người dùng cho app. */
export const GET = handle(async () => {
  const id = await requireUserId();
  const u = await db.user.findUniqueOrThrow({
    where: { id },
    select: { id: true, email: true, name: true, timezone: true, aiEnabled: true, locale: true },
  });
  const guest = isGuestEmail(u.email);
  return Response.json({
    user: {
      ...u,
      email: guest ? null : u.email,
      guest,
      ai: aiConfigured && u.aiEnabled && (!guest || guestAi),
    },
    today: todayIn(u.timezone),
  });
});

const patchSchema = z.object({ locale: z.enum(LOCALES) }).strict();

/** PATCH — app đổi ngôn ngữ: lưu lại để lời nhắc gửi về đúng ngôn ngữ. */
export const PATCH = handle(async (req: Request) => {
  const id = await requireUserId();
  const { locale } = patchSchema.parse(await req.json());
  await db.user.update({ where: { id }, data: { locale } });
  return Response.json({ locale });
});
