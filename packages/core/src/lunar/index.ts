import {
  canChiDay,
  canChiMonth,
  canChiYear,
  currentSolarTerm,
  solarTermStartingOn,
  zodiac,
} from "./cancchi";
import { jdToLunar, solarToJd } from "./convert";
import type { CanChi, LunarDate, SolarDate } from "./types";

export * from "./types";
export * from "./convert";
export * from "./cancchi";
export { VN_TZ } from "./astronomy";

export interface DayInfo {
  solar: SolarDate;
  jd: number;
  weekday: number; // 0 = Chủ nhật
  lunar: LunarDate;
  yearCanChi: CanChi;
  monthCanChi: CanChi;
  dayCanChi: CanChi;
  zodiac: string;
  solarTerm: string; // tiết khí hiện tại
  solarTermStart: string | null; // có giá trị nếu hôm nay là ngày vào tiết
}

/** Toàn bộ thông tin lịch của một ngày dương. */
export function getDayInfo(solar: SolarDate): DayInfo {
  const jd = solarToJd(solar);
  const lunar = jdToLunar(jd);
  return {
    solar,
    jd,
    weekday: (jd + 1) % 7,
    lunar,
    yearCanChi: canChiYear(lunar.year),
    monthCanChi: canChiMonth(lunar.year, lunar.month),
    dayCanChi: canChiDay(jd),
    zodiac: zodiac(lunar.year),
    solarTerm: currentSolarTerm(jd),
    solarTermStart: solarTermStartingOn(jd),
  };
}
