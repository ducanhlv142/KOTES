import { z } from "zod";
import { MAX_YEAR, MIN_YEAR } from "@/core/lunar";
import { HOLIDAYS, holidaysBetween } from "@/core/holidays";
import { handle, parseQuery } from "@/lib/http";
import { auth } from "@/auth";
import { getHolidayPrefs } from "@/modules/events/service";

const querySchema = z.object({
  year: z.coerce.number().int().min(MIN_YEAR).max(MAX_YEAR).optional(),
});

/** GET /api/holidays — danh mục ngày lễ; ?year=2026 để kèm ngày dương cụ thể. */
export const GET = handle(async (req: Request) => {
  const { year } = parseQuery(req, querySchema);
  const session = await auth();
  const prefs = session?.user?.id ? await getHolidayPrefs(session.user.id) : {};
  const catalog = HOLIDAYS.map((h) => ({ ...h, enabled: prefs[h.key] ?? h.defaultEnabled }));
  if (!year) return Response.json({ holidays: catalog });
  const occurrences = holidaysBetween(
    { year, month: 1, day: 1 },
    { year, month: 12, day: 31 },
    Object.fromEntries(catalog.map((h) => [h.key, true])),
  ).map((o) => ({ key: o.holiday.key, name: o.holiday.name, iso: o.iso, lunar: o.lunar }));
  return Response.json({ holidays: catalog, occurrences });
});
