// Giao diện theo mùa: chế độ (tự động theo ngày, tắt, hoặc giữ một mùa) và hiệu ứng rơi,
// lưu trong cookie của trình duyệt để trang vẽ đúng ngay từ máy chủ.

import { cookies } from "next/headers";
import { isSeasonId, nextSeason, seasonOn, type SeasonId, type SeasonNow } from "@/core/seasons";
import { todayIn } from "./dates";

export const SEASON_COOKIE = "kotes-season";
export const FX_COOKIE = "kotes-fx";

export type SeasonMode = "auto" | "off" | SeasonId;

export interface Appearance {
  mode: SeasonMode;
  /** Hiệu ứng rơi/bay (tuyết, hoa…). */
  fx: boolean;
  /** Mùa đang hiện (null khi tắt hoặc không có mùa nào). */
  season: SeasonNow | null;
}

export async function getAppearance(timezone = "Asia/Ho_Chi_Minh"): Promise<Appearance> {
  const jar = await cookies();
  const raw = jar.get(SEASON_COOKIE)?.value;
  const mode: SeasonMode = raw === "off" || isSeasonId(raw) ? raw : "auto";
  const fx = jar.get(FX_COOKIE)?.value !== "0";
  const season =
    mode === "off"
      ? null
      : mode === "auto"
        ? seasonOn(todayIn(timezone))
        : nextSeason(mode, todayIn(timezone));
  return { mode, fx, season };
}
