import {
  VN_TZ,
  SYNODIC_MONTH,
  LUNAR_EPOCH,
  jdFromDate,
  jdToDate,
  leapMonthOffset,
  lunarMonth11,
  newMoonDay,
} from "./astronomy";
import type { LunarDate, SolarDate } from "./types";

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

const int = Math.floor;

export function assertSupportedYear(year: number, min = MIN_YEAR): void {
  if (!Number.isInteger(year) || year < min || year > MAX_YEAR) {
    throw new RangeError(`Năm ${year} ngoài phạm vi hỗ trợ ${MIN_YEAR}–${MAX_YEAR}`);
  }
}

export function solarToJd(d: SolarDate): number {
  return jdFromDate(d.day, d.month, d.year);
}

export function jdToSolar(jd: number): SolarDate {
  return jdToDate(jd);
}

export function daysInSolarMonth(year: number, month: number): number {
  return (
    jdFromDate(1, month === 12 ? 1 : month + 1, month === 12 ? year + 1 : year) -
    jdFromDate(1, month, year)
  );
}

export function isValidSolarDate({ year, month, day }: SolarDate): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInSolarMonth(year, month)
  );
}

export function jdToLunar(jd: number, tz = VN_TZ): LunarDate {
  // Ước lượng k rồi hiệu chỉnh: công thức trung bình có thể lệch ±1 tháng.
  let k = int((jd - LUNAR_EPOCH) / SYNODIC_MONTH);
  while (newMoonDay(k + 1, tz) <= jd) k++;
  while (newMoonDay(k, tz) > jd) k--;
  const monthStart = newMoonDay(k, tz);

  const yy = jdToDate(jd).year;
  let a11 = lunarMonth11(yy, tz);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = lunarMonth11(yy - 1, tz);
  } else {
    lunarYear = yy + 1;
    b11 = lunarMonth11(yy + 1, tz);
  }
  const day = jd - monthStart + 1;
  const diff = int((monthStart - a11) / 29);
  let isLeap = false;
  let month = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11, tz);
    if (diff >= leapDiff) {
      month = diff + 10;
      if (diff === leapDiff) isLeap = true;
    }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && diff < 4) lunarYear -= 1;
  return { year: lunarYear, month, day, isLeap };
}

/** Dương → Âm. Throws RangeError nếu ngoài 1900–2100. */
export function solarToLunar(d: SolarDate, tz = VN_TZ): LunarDate {
  assertSupportedYear(d.year);
  if (!isValidSolarDate(d))
    throw new RangeError(`Ngày dương không hợp lệ: ${d.day}/${d.month}/${d.year}`);
  return jdToLunar(solarToJd(d), tz);
}

/** Âm → jd; trả null nếu ngày âm không tồn tại (tháng nhuận sai, ngày 30 của tháng thiếu...). */
export function lunarToJd(l: LunarDate, tz = VN_TZ): number | null {
  const { year, month, day, isLeap } = l;
  if (month < 1 || month > 12 || day < 1 || day > 30) return null;
  let a11: number;
  let b11: number;
  if (month < 11) {
    a11 = lunarMonth11(year - 1, tz);
    b11 = lunarMonth11(year, tz);
  } else {
    a11 = lunarMonth11(year, tz);
    b11 = lunarMonth11(year + 1, tz);
  }
  const k = int(0.5 + (a11 - LUNAR_EPOCH) / SYNODIC_MONTH);
  let off = month - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset(a11, tz);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (isLeap && month !== leapMonth) return null;
    if (isLeap || off >= leapOff) off += 1;
  } else if (isLeap) {
    return null;
  }
  const monthStart = newMoonDay(k + off, tz);
  const jd = monthStart + day - 1;
  // Kiểm tra ngày không tràn sang tháng sau (vd 30 của tháng thiếu).
  if (day > lunarMonthLengthFromStart(monthStart, tz)) return null;
  return jd;
}

function lunarMonthLengthFromStart(monthStart: number, tz: number): number {
  const k = int((monthStart - LUNAR_EPOCH) / SYNODIC_MONTH + 0.5);
  return newMoonDay(k + 1, tz) - monthStart;
}

/** Âm → Dương; null nếu ngày âm không tồn tại. */
export function lunarToSolar(l: LunarDate, tz = VN_TZ): SolarDate | null {
  // Năm âm 1899 tồn tại vì 1/1–30/1/1900 dương vẫn thuộc năm âm 1899.
  assertSupportedYear(l.year, MIN_YEAR - 1);
  const jd = lunarToJd(l, tz);
  return jd === null ? null : jdToDate(jd);
}

/** Tháng nhuận (1–12) của năm âm, hoặc null nếu năm đó không nhuận. */
export function leapMonthOfYear(lunarYear: number, tz = VN_TZ): number | null {
  const spanLeap = (a11: number, b11: number): number | null => {
    if (b11 - a11 <= 365) return null;
    let m = leapMonthOffset(a11, tz) - 2;
    if (m < 0) m += 12;
    return m;
  };
  // Khoảng [tháng 11 năm trước, tháng 11 năm nay) chứa tháng 11, 12 của năm trước và tháng 1–10.
  const early = spanLeap(lunarMonth11(lunarYear - 1, tz), lunarMonth11(lunarYear, tz));
  if (early !== null && early <= 10) return early;
  // Nhuận rơi vào tháng 11/12 của chính năm này nằm ở khoảng kế tiếp.
  const late = spanLeap(lunarMonth11(lunarYear, tz), lunarMonth11(lunarYear + 1, tz));
  if (late !== null && late >= 11) return late;
  return null;
}

/** Số ngày (29|30) của một tháng âm; null nếu tháng không tồn tại. */
export function lunarMonthLength(
  lunarYear: number,
  month: number,
  isLeap = false,
  tz = VN_TZ,
): 29 | 30 | null {
  const first = lunarToJd({ year: lunarYear, month, day: 1, isLeap }, tz);
  if (first === null) return null;
  return lunarMonthLengthFromStart(first, tz) as 29 | 30;
}
