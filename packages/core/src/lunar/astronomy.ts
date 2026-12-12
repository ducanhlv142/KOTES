/**
 * Thuật toán âm lịch Việt Nam của Hồ Ngọc Đức (tính theo điểm Sóc và trung khí,
 * múi giờ UTC+7). Không dùng thư viện lịch Trung Quốc (UTC+8).
 * Mọi hàm ở đây là thuần túy, chỉ dùng số.
 */

export const VN_TZ = 7;
const PI = Math.PI;
const DR = PI / 180;
const SYNODIC = 29.530588853;
const EPOCH = 2415021.076998695;

const int = Math.floor;

/** Ngày Julian (số nguyên) của ngày dương lịch. */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = int((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + int((153 * m + 2) / 5) + 365 * y + int(y / 4) - int(y / 100) + int(y / 400) - 32045;
  if (jd < 2299161) jd = dd + int((153 * m + 2) / 5) + 365 * y + int(y / 4) - 32083;
  return jd;
}

export function jdToDate(jd: number): { day: number; month: number; year: number } {
  let b: number;
  let c: number;
  if (jd > 2299160) {
    const a = jd + 32044;
    b = int((4 * a + 3) / 146097);
    c = a - int((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = int((4 * c + 3) / 1461);
  const e = c - int((1461 * d) / 4);
  const m = int((5 * e + 2) / 153);
  return {
    day: e - int((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * int(m / 10),
    year: b * 100 + d - 4800 + int(m / 10),
  };
}

/** Ngày Julian (dạng thực) của lần Sóc thứ k kể từ 1/1/1900. */
export function newMoon(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * DR);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let c1 = (0.1734 - 0.000393 * T) * Math.sin(M * DR) + 0.0021 * Math.sin(2 * DR * M);
  c1 -= 0.4068 * Math.sin(Mpr * DR) - 0.0161 * Math.sin(DR * 2 * Mpr);
  c1 -= 0.0004 * Math.sin(DR * 3 * Mpr);
  c1 += 0.0104 * Math.sin(DR * 2 * F) - 0.0051 * Math.sin(DR * (M + Mpr));
  c1 -= 0.0074 * Math.sin(DR * (M - Mpr)) - 0.0004 * Math.sin(DR * (2 * F + M));
  c1 -= 0.0004 * Math.sin(DR * (2 * F - M)) + 0.0006 * Math.sin(DR * (2 * F + Mpr));
  c1 += 0.001 * Math.sin(DR * (2 * F - Mpr)) + 0.0005 * Math.sin(DR * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return jd1 + c1 - deltat;
}

/** Kinh độ Mặt Trời (rad, 0..2π) tại thời điểm JD (UT). */
export function sunLongitude(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(DR * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(DR * 2 * M) + 0.00029 * Math.sin(DR * 3 * M);
  let L = (L0 + DL) * DR;
  L -= PI * 2 * int(L / (PI * 2));
  return L;
}

/** Cung 30° (0..11) của Mặt Trời vào nửa đêm bắt đầu ngày jd. */
export function sunSector(jd: number, tz = VN_TZ): number {
  return int((sunLongitude(jd - 0.5 - tz / 24) / PI) * 6);
}

/** Cung 15° (0..23) — dùng cho 24 tiết khí. 0 = Xuân phân. */
export function solarTermIndexAt(jd: number, tz = VN_TZ): number {
  return int((sunLongitude(jd - 0.5 - tz / 24) / PI) * 12);
}

const newMoonCache = new Map<number, number>();
export function newMoonDay(k: number, tz = VN_TZ): number {
  const key = k * 100 + tz;
  let v = newMoonCache.get(key);
  if (v === undefined) {
    v = int(newMoon(k) + 0.5 + tz / 24);
    newMoonCache.set(key, v);
  }
  return v;
}

const m11Cache = new Map<number, number>();
/** Ngày bắt đầu tháng 11 âm lịch của năm dương yy (chứa Đông chí). */
export function lunarMonth11(yy: number, tz = VN_TZ): number {
  const key = yy * 100 + tz;
  let v = m11Cache.get(key);
  if (v === undefined) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = int(off / SYNODIC);
    let nm = newMoonDay(k, tz);
    if (sunSector(nm, tz) >= 9) nm = newMoonDay(k - 1, tz);
    v = nm;
    m11Cache.set(key, v);
  }
  return v;
}

/** Vị trí (tính từ tháng 11) của tháng nhuận trong năm có 13 tháng. */
export function leapMonthOffset(a11: number, tz = VN_TZ): number {
  const k = int((a11 - EPOCH) / SYNODIC + 0.5);
  let last: number;
  let i = 1;
  let arc = sunSector(newMoonDay(k + i, tz), tz);
  do {
    last = arc;
    i++;
    arc = sunSector(newMoonDay(k + i, tz), tz);
  } while (arc !== last && i < 14);
  return i - 1;
}

export const SYNODIC_MONTH = SYNODIC;
export const LUNAR_EPOCH = EPOCH;
