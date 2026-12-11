import { z } from "zod";
import { isValidSolarDate, type SolarDate } from "@/core/lunar";
import { fromIso, toIso } from "@/core/recurrence";

/** Ngày dương dạng YYYY-MM-DD → SolarDate. */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày dạng YYYY-MM-DD")
  .transform(fromIso)
  .refine(isValidSolarDate, "Ngày không tồn tại");

/** Hôm nay theo một múi giờ IANA (mặc định giờ Việt Nam). */
export function todayIn(timeZone = "Asia/Ho_Chi_Minh", now = new Date()): SolarDate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return fromIso(parts);
}

export { toIso };
