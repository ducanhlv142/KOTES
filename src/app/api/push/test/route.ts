import { HttpError, handle, requireUserId } from "@/lib/http";
import { PermanentSendError, sendPush } from "@/modules/notifications/channels";

/** POST: gửi một thông báo thử tới mọi thiết bị của người dùng. */
export const POST = handle(async () => {
  const userId = await requireUserId();
  try {
    await sendPush(
      { userId, email: null },
      {
        title: "KOTES đã bật thông báo",
        body: "Bạn sẽ nhận lời nhắc giỗ, sinh nhật và ngày lễ ở đây.",
        url: "/dashboard",
        tag: "test",
      },
    );
  } catch (err) {
    throw new HttpError(err instanceof PermanentSendError ? 409 : 502, (err as Error).message);
  }
  return Response.json({ ok: true });
});
