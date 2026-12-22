// Ngày lễ Việt Nam: dataset JSON + tính ngày dương trong một khoảng.

import { z } from "zod";
import { daysInSolarMonth, solarToJd, type SolarDate } from "../lunar";
import { addDays, makeOccurrence, occurrencesBetween, type Occurrence } from "../recurrence";
import raw from "./vn-holidays.json";

export const holidaySchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  calendar: z.enum(["solar", "lunar"]),
  recurrence: z.enum(["yearly", "monthly"]).default("yearly"),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  /** Dời so với ngày gốc, vd Giao thừa = mùng 1 Tết − 1 ngày (đúng cả khi tháng Chạp thiếu/nhuận). */
  offsetDays: z.number().int().default(0),
  /**
   * Ngày tính theo thứ trong tháng, vd Ngày của Mẹ = Chủ nhật (weekday 0) thứ 2 (n 2) của tháng 5.
   * Khi có, bỏ qua `day` (chỉ dùng cho lịch dương, lặp hằng năm).
   */
  nthWeekday: z
    .object({ n: z.number().int().min(1).max(5), weekday: z.number().int().min(0).max(6) })
    .optional(),
  /**
   * public: nghỉ lễ theo Bộ luật Lao động; traditional: lễ truyền thống; observance: ngày kỷ niệm;
   * popular: ngày phổ biến (Valentine, Ngày của Mẹ, Halloween…); monthly: mùng 1/Rằm.
   */
  category: z.enum(["public", "traditional", "observance", "popular", "monthly"]),
  defaultEnabled: z.boolean(),
  /**
   * Năm bắt đầu thành ngày nghỉ hưởng lương (khi luật sửa đổi có hiệu lực giữa chừng).
   * Trước năm này ngày lễ mang category gốc (thường là observance).
   */
  publicFromYear: z.number().int().optional(),
});

export type Holiday = z.infer<typeof holidaySchema>;

export const HOLIDAYS: readonly Holiday[] = z.array(holidaySchema).parse(raw);

const byKey = new Map(HOLIDAYS.map((h) => [h.key, h]));
if (byKey.size !== HOLIDAYS.length) throw new Error("vn-holidays.json có key trùng");

export function getHoliday(key: string): Holiday | undefined {
  return byKey.get(key);
}

/** Loại ngày lễ trong một năm cụ thể (tính tới publicFromYear). */
export function holidayCategoryIn(h: Holiday, year: number): Holiday["category"] {
  return h.publicFromYear !== undefined && year >= h.publicFromYear ? "public" : h.category;
}

/** JD của thứ `weekday` (0 = Chủ nhật) lần thứ `n` trong tháng; null nếu tháng không có. */
export function nthWeekdayJd(
  year: number,
  month: number,
  n: number,
  weekday: number,
): number | null {
  const first = solarToJd({ year, month, day: 1 });
  const offset = (weekday - ((first + 1) % 7) + 7) % 7;
  const day = 1 + offset + (n - 1) * 7;
  return day <= daysInSolarMonth(year, month) ? first + day - 1 : null;
}

export interface HolidayOccurrence extends Occurrence {
  holiday: Holiday;
}

/**
 * Các ngày lễ đang bật trong [from, to].
 * @param enabled ghi đè bật/tắt theo key (từ UserHolidayPref); key không có thì dùng defaultEnabled.
 */
export function holidaysBetween(
  from: SolarDate,
  to: SolarDate,
  enabled: Record<string, boolean> = {},
): HolidayOccurrence[] {
  const active = HOLIDAYS.filter((h) => enabled[h.key] ?? h.defaultEnabled);
  const result: HolidayOccurrence[] = [];
  const fromJd = solarToJd(from);
  const toJd = solarToJd(to);
  for (const h of active) {
    if (h.nthWeekday) {
      for (let y = from.year; y <= to.year; y++) {
        const jd = nthWeekdayJd(y, h.month, h.nthWeekday.n, h.nthWeekday.weekday);
        if (jd !== null && jd >= fromJd && jd <= toJd)
          result.push({ ...makeOccurrence(jd, null, false), holiday: h });
      }
      continue;
    }
    // Nới khoảng tìm theo offset rồi lọc lại.
    const occ = occurrencesBetween(
      { calendar: h.calendar, day: h.day, month: h.month, recurrence: h.recurrence },
      addDays(from, -h.offsetDays),
      addDays(to, -h.offsetDays),
    );
    for (const o of occ) {
      const shifted = h.offsetDays
        ? makeOccurrence(o.jd + h.offsetDays, o.anniversary, o.adjusted)
        : o;
      result.push({ ...shifted, holiday: h });
    }
  }
  // Mùng 1/Rằm trùng ngày với lễ cụ thể (Tết, Rằm tháng Giêng, Vu Lan…) thì chỉ giữ lễ cụ thể.
  const specificDays = new Set(
    result.filter((r) => r.holiday.category !== "monthly").map((r) => r.iso),
  );
  return result
    .filter((r) => r.holiday.category !== "monthly" || !specificDays.has(r.iso))
    .sort((a, b) => a.jd - b.jd || a.holiday.key.localeCompare(b.holiday.key));
}
