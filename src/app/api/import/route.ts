import { HttpError, handle, requireUserId } from "@/lib/http";
import { parseEventsCsv, parseEventsJson } from "@/modules/interop/transfer";

/** POST multipart (field "file", .csv hoặc .json) → xem trước từng dòng, chưa lưu gì. */
export const POST = handle(async (req: Request) => {
  await requireUserId();
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Chưa chọn file");
  if (file.size > 2 * 1024 * 1024) throw new HttpError(400, "File lớn hơn 2 MB");
  const text = await file.text();
  const isJson = file.name.toLowerCase().endsWith(".json") || text.trimStart().startsWith("{");
  return Response.json({ rows: isJson ? parseEventsJson(text) : parseEventsCsv(text) });
});
