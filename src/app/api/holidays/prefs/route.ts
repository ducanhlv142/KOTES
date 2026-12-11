import { z } from "zod";
import { getHoliday } from "@/core/holidays";
import { HttpError, handle, readJson, requireUserId } from "@/lib/http";
import { setHolidayPref } from "@/modules/events/service";

const bodySchema = z.object({ key: z.string(), enabled: z.boolean() });

/** PUT /api/holidays/prefs { key, enabled } — bật/tắt một ngày lễ cho người dùng. */
export const PUT = handle(async (req: Request) => {
  const userId = await requireUserId();
  const { key, enabled } = await readJson(req, bodySchema);
  if (!getHoliday(key)) throw new HttpError(400, `Không có ngày lễ "${key}"`);
  await setHolidayPref(userId, key, enabled);
  return Response.json({ key, enabled });
});
