import { env } from "@/lib/env";

/** Còn được gọi không, theo số lần đã dùng trong 1 giờ / 1 ngày qua. Hàm thuần. */
export function quotaExceeded(
  used: { hour: number; day: number },
  limits = { hour: env.AI_LIMIT_HOUR, day: env.AI_LIMIT_DAY },
) {
  if (used.day >= limits.day) return "Bạn đã dùng hết lượt AI hôm nay, thử lại vào ngày mai.";
  if (used.hour >= limits.hour)
    return "Bạn dùng AI hơi nhiều trong giờ qua, nghỉ một lát rồi thử lại.";
  return null;
}
