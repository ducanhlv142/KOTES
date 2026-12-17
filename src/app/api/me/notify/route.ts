import { HttpError, handle, requireUserId } from "@/lib/http";
import { getNotifyPrefs, notifyPrefsPatchSchema, saveNotifyPrefs } from "@/modules/reminders/prefs";

/** GET — âm thanh mặc định và cài đặt nhắc mùng 1/Rằm. */
export const GET = handle(async () => Response.json(await getNotifyPrefs(await requireUserId())));

/** PUT — đổi một hoặc cả hai phần: { sound?, lunar? }. */
export const PUT = handle(async (req: Request) => {
  const userId = await requireUserId();
  const parsed = notifyPrefsPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
  return Response.json(await saveNotifyPrefs(userId, parsed.data));
});
