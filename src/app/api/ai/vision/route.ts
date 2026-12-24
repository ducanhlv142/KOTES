import { db } from "@/lib/db";
import { todayIn } from "@/lib/dates";
import { HttpError, handle, requireUserId } from "@/lib/http";
import { listEvents } from "@/modules/events/service";
import { markDuplicates } from "@/modules/interop/transfer";
import { guardAI, recordUsage } from "@/modules/ai/quota";
import { eventsFromImage, IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/modules/ai/vision";

/** POST multipart (field "image") → các sự kiện nháp đọc từ ảnh, chưa lưu gì. */
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const file = (await req.formData().catch(() => null))?.get("image");
  if (!(file instanceof File)) throw new HttpError(400, "Chưa chọn ảnh");
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new HttpError(400, "Chỉ nhận ảnh JPG, PNG, WEBP hoặc GIF");
  if (file.size > MAX_IMAGE_BYTES)
    throw new HttpError(400, "Ảnh lớn hơn 5 MB, hãy chụp lại hoặc giảm kích thước");
  const provider = await guardAI(userId);
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const r = await eventsFromImage(
    provider,
    { mediaType: file.type, base64 },
    todayIn(user?.timezone),
  );
  await recordUsage(userId, "vision", r.usage);
  return Response.json({
    rows: markDuplicates(r.rows, await listEvents(userId)),
    note: r.note,
  });
});
