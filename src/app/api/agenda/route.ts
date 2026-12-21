import { z } from "zod";
import { db } from "@/lib/db";
import { isoDateSchema, todayIn } from "@/lib/dates";
import { handle, parseQuery, requireUserId } from "@/lib/http";
import { addDays } from "@/core/recurrence";
import { anniversaryText, holidayName, LOCALES } from "@/core/i18n";
import { getAgenda } from "@/modules/events/service";

const querySchema = z.object({
  from: isoDateSchema.optional(),
  days: z.coerce.number().int().min(1).max(400).default(30),
  holidays: z
    .enum(["0", "1"])
    .default("1")
    .transform((v) => v === "1"),
  /** Đổi tên ngày lễ và nhãn "giỗ lần thứ N" sang ngôn ngữ này (mặc định giữ tiếng Việt). */
  lang: z.enum(LOCALES).optional(),
});

/** GET /api/agenda?from=YYYY-MM-DD&days=30&holidays=1 — sự kiện + ngày lễ sắp tới. */
export const GET = handle(async (req: Request) => {
  const userId = await requireUserId();
  const q = parseQuery(req, querySchema);
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const from = q.from ?? todayIn(user?.timezone);
  const to = addDays(from, q.days - 1);
  const items = await getAgenda(userId, from, to, { holidays: q.holidays });
  const lang = q.lang;
  return Response.json({
    from,
    to,
    items:
      lang && lang !== "vi"
        ? items.map((i) => ({
            ...i,
            title: i.source === "holiday" ? holidayName(lang, i.ref, i.title) : i.title,
            label: anniversaryText(lang, i.kind, i.anniversary),
          }))
        : items,
  });
});
