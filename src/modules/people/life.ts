// Tuổi và ngày sinh, ngày mất của người trong gia phả. Hàm thuần, chịu được thông tin thiếu.

import { lunarToSolar, MIN_YEAR, solarToLunar, type LunarDate, type SolarDate } from "@/core/lunar";
import type { PersonLike } from "./derive";

export interface LifeDate {
  calendar: "solar" | "lunar";
  day: number | null;
  month: number | null;
  year: number | null;
  isLeap: boolean;
  /** Chỉ có khi đủ ngày, tháng, năm và năm từ 1900. */
  solar: SolarDate | null;
  lunar: LunarDate | null;
}

/** null: chưa biết gì về ngày này. */
export function lifeDate(p: PersonLike, which: "birth" | "death"): LifeDate | null {
  const day = p[`${which}Day`];
  const month = p[`${which}Month`];
  const year = p[`${which}Year`];
  if (!day && !month && !year) return null;
  const calendar =
    p[`${which}Calendar`] === "solar" || p[`${which}Calendar`] === "lunar"
      ? (p[`${which}Calendar`] as "solar" | "lunar")
      : which === "death"
        ? "lunar"
        : "solar";
  const isLeap = calendar === "lunar" && p[`${which}IsLeap`];
  let solar: SolarDate | null = null;
  let lunar: LunarDate | null = null;
  if (day && month && year && year >= MIN_YEAR) {
    try {
      if (calendar === "solar") {
        solar = { day, month, year };
        lunar = solarToLunar(solar);
      } else {
        lunar = { day, month, year, isLeap };
        solar = lunarToSolar(lunar);
      }
    } catch {
      // Ngoài khoảng lịch tính được: chỉ hiện đúng những gì đã ghi.
    }
  }
  return { calendar, day, month, year, isLeap, solar, lunar };
}

export interface Lifespan {
  /** Tuổi ta (tuổi mụ), cách ghi trên bài vị, bia mộ: sinh ra tính 1, qua mỗi Tết thêm 1. */
  counted: number;
  /** Tuổi tròn; chỉ có khi biết đủ ngày sinh và ngày mất. */
  exact: number | null;
}

/** Tuổi lúc mất. null khi thiếu năm sinh hoặc năm mất. */
export function lifespan(p: PersonLike): Lifespan | null {
  const b = lifeDate(p, "birth");
  const d = lifeDate(p, "death");
  if (!b?.year || !d?.year) return null;
  const counted = (d.lunar?.year ?? d.year) - (b.lunar?.year ?? b.year) + 1;
  if (counted < 1 || counted > 150) return null;
  let exact: number | null = null;
  if (b.solar && d.solar) {
    const before =
      d.solar.month < b.solar.month ||
      (d.solar.month === b.solar.month && d.solar.day < b.solar.day);
    exact = Math.max(0, d.solar.year - b.solar.year - (before ? 1 : 0));
  }
  return { counted, exact };
}

/** Từ 60 tuổi ta trở lên gọi là hưởng thọ, trẻ hơn là hưởng dương. */
export const isLongLife = (counted: number) => counted >= 60;
