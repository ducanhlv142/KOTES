import { isValidSolarDate, MAX_YEAR, MIN_YEAR, type SolarDate } from "@/core/lunar";
import { fromIso } from "@/core/recurrence";

/** Đọc ?d=YYYY-MM-DD an toàn; sai định dạng hoặc ngoài 1900–2100 thì trả fallback. */
export function parseDayParam(
  value: string | string[] | undefined,
  fallback: SolarDate,
): SolarDate {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const d = fromIso(value);
  return isValidSolarDate(d) && d.year >= MIN_YEAR && d.year <= MAX_YEAR ? d : fallback;
}

/** Đọc ?m=YYYY-MM. */
export function parseMonthParam(
  value: string | string[] | undefined,
  fallback: { year: number; month: number },
): { year: number; month: number } {
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})$/.exec(value) : null;
  if (!m) return fallback;
  const year = Number(m[1]);
  const month = Number(m[2]);
  return month >= 1 && month <= 12 && year >= MIN_YEAR && year <= MAX_YEAR
    ? { year, month }
    : fallback;
}
