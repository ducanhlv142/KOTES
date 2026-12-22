// GET /api/places?q=…&lang=vi — tìm nơi sinh (kho GeoNames offline, thêm OpenStreetMap khi ít kết quả).

import { z } from "zod";
import { LOCALES } from "@/core/i18n";
import { handle, requireUserId } from "@/lib/http";
import { fold, searchPlaces } from "@/modules/divination/places";
import { searchPlacesOnline } from "@/modules/divination/places-online";

const query = z.object({
  q: z.string().max(100).default(""),
  lang: z.enum(LOCALES).default("vi"),
});

export const GET = handle(async (req: Request) => {
  await requireUserId();
  const { q, lang } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const items = searchPlaces(q, lang, 8);
  let online = false;
  if (fold(q).length >= 3 && items.length < 3) {
    const extra = await searchPlacesOnline(q, lang, 5);
    // Bỏ kết quả online trùng nơi đã có (cách nhau dưới ~10 km).
    const fresh = extra.filter(
      (e) => !items.some((i) => Math.abs(i.lat - e.lat) < 0.1 && Math.abs(i.lon - e.lon) < 0.1),
    );
    online = fresh.length > 0;
    items.push(...fresh);
  }
  return Response.json({ items, online });
});
