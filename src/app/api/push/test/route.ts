import { HttpError, handle, requireUserId } from "@/lib/http";
import { PermanentSendError, sendPush } from "@/modules/notifications/channels";
import { db } from "@/lib/db";
import { NOTIFY_TEXT, notifyLocale } from "@/modules/notifications/message";
import { isSoundId } from "@/core/sounds";

/** POST: gửi một thông báo thử tới mọi thiết bị của người dùng. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  // Nghe thử: dùng âm thanh được chọn (nếu gửi kèm), không thì âm thanh mặc định của người dùng.
  const body = (await req.json().catch(() => ({}))) as { sound?: unknown };
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { notifySound: true, locale: true },
  });
  const sound = isSoundId(body.sound)
    ? body.sound
    : isSoundId(user.notifySound)
      ? user.notifySound
      : "default";
  try {
    await sendPush(
      { userId, email: null },
      {
        title: NOTIFY_TEXT[notifyLocale(user.locale)].testTitle,
        body: NOTIFY_TEXT[notifyLocale(user.locale)].testBody,
        url: "/dashboard",
        tag: "test",
        sound,
      },
    );
  } catch (err) {
    throw new HttpError(err instanceof PermanentSendError ? 409 : 502, (err as Error).message);
  }
  return Response.json({ ok: true });
});
