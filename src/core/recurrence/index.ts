// Tính các lần xảy ra của một sự kiện lặp theo lịch âm hoặc dương.
// TS thuần, không phụ thuộc DB/framework — dùng được cả client lẫn worker.

import {
  MAX_YEAR,
  MIN_YEAR,
  daysInSolarMonth,
  jdToLunar,
  jdToSolar,
  lunarMonthLength,
  lunarToJd,
  leapMonthOfYear,
  solarToJd,
  type LunarDate,
  type SolarDate,
} from "@/core/lunar";

export type CalendarKind = "solar" | "lunar";
export type Recurrence = "yearly" | "monthly" | "once";
/** Sự kiện gốc rơi vào tháng nhuận thì những năm sau cúng vào tháng nào. */
export type LeapMonthPolicy = "regular_month" | "leap_month" | "both";
/** Ngày 30 âm nhưng tháng năm đó chỉ có 29 ngày. */
export type Day30Policy = "use_29" | "use_1_next";
/** 29/02 dương vào năm không nhuận. */
export type Feb29Policy = "feb28" | "mar1";

export interface RecurringSpec {
  calendar: CalendarKind;
  day: number;
  month: number;
  /** Năm gốc (năm âm nếu calendar = lunar). Bắt buộc với recurrence = once. */
  year?: number | null;
  isLeapMonth?: boolean;
  recurrence: Recurrence;
  leapMonthPolicy?: LeapMonthPolicy;
  day30Policy?: Day30Policy;
  feb29Policy?: Feb29Policy;
}

export interface Occurrence {
  date: SolarDate;
  /** YYYY-MM-DD (dương) — dùng làm khóa ổn định cho dispatch nhắc nhở. */
  iso: string;
  jd: number;
  lunar: LunarDate;
  /** Lần thứ N kể từ năm gốc (giỗ lần thứ N, tròn N tuổi); null nếu không xác định. */
  anniversary: number | null;
  /** true nếu ngày đã bị dời theo policy (ngày 30 thiếu, 29/02, tháng nhuận không tồn tại...). */
  adjusted: boolean;
}

export function toIso({ year, month, day }: SolarDate): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function fromIso(iso: string): SolarDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new RangeError(`Ngày không hợp lệ: ${iso}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function addDays(d: SolarDate, n: number): SolarDate {
  return jdToSolar(solarToJd(d) + n);
}

const RANGE_START = solarToJd({ year: MIN_YEAR, month: 1, day: 1 });
const RANGE_END = solarToJd({ year: MAX_YEAR, month: 12, day: 31 });

export function makeOccurrence(
  jd: number,
  anniversary: number | null,
  adjusted: boolean,
): Occurrence {
  const date = jdToSolar(jd);
  return { date, iso: toIso(date), jd, lunar: jdToLunar(jd), anniversary, adjusted };
}

/** jd của ngày `day` trong tháng âm (year, month, isLeap), áp dụng day30Policy. */
function lunarDayJd(
  year: number,
  month: number,
  isLeap: boolean,
  day: number,
  policy: Day30Policy,
): { jd: number; adjusted: boolean } | null {
  const first = lunarToJd({ year, month, day: 1, isLeap });
  if (first === null) return null;
  const len = lunarMonthLength(year, month, isLeap);
  if (len === null) return null;
  if (day <= len) return { jd: first + day - 1, adjusted: false };
  // day = 30 nhưng tháng thiếu.
  return policy === "use_29"
    ? { jd: first + len - 1, adjusted: true }
    : { jd: first + len, adjusted: true };
}

/** Các tháng (thường/nhuận) mà sự kiện âm hằng năm rơi vào trong năm âm `year`. */
function lunarYearlyMonths(
  spec: RecurringSpec,
  year: number,
): { isLeap: boolean; adjusted: boolean }[] {
  if (!spec.isLeapMonth) return [{ isLeap: false, adjusted: false }];
  const hasLeap = leapMonthOfYear(year) === spec.month;
  switch (spec.leapMonthPolicy ?? "regular_month") {
    case "regular_month":
      // Cúng tháng thường là cách làm mặc định, không coi là dời ngày.
      return [{ isLeap: false, adjusted: false }];
    case "leap_month":
      return hasLeap ? [{ isLeap: true, adjusted: false }] : [{ isLeap: false, adjusted: true }];
    case "both":
      return hasLeap
        ? [
            { isLeap: false, adjusted: false },
            { isLeap: true, adjusted: false },
          ]
        : [{ isLeap: false, adjusted: true }];
  }
}

function lunarOccurrences(spec: RecurringSpec, fromJd: number, toJd: number): Occurrence[] {
  const policy = spec.day30Policy ?? "use_29";
  const out: Occurrence[] = [];

  if (spec.recurrence === "monthly") {
    // Duyệt từng tháng âm (kể cả tháng nhuận) giao với [from, to].
    const startLunar = jdToLunar(fromJd);
    let monthStart = fromJd - startLunar.day + 1;
    while (monthStart <= toJd) {
      const l = jdToLunar(monthStart);
      const len = lunarMonthLength(l.year, l.month, l.isLeap);
      if (len === null) break;
      const r = lunarDayJd(l.year, l.month, l.isLeap, spec.day, policy);
      if (r && r.jd >= fromJd && r.jd <= toJd) out.push(makeOccurrence(r.jd, null, r.adjusted));
      monthStart += len;
    }
    return out;
  }

  if (spec.recurrence === "once") {
    if (spec.year == null) return out;
    const r = lunarDayJd(spec.year, spec.month, !!spec.isLeapMonth, spec.day, policy);
    if (r && r.jd >= fromJd && r.jd <= toJd) out.push(makeOccurrence(r.jd, 0, r.adjusted));
    return out;
  }

  // yearly: năm âm chứa `from` có thể bắt đầu từ năm dương trước đó.
  const y0 = jdToLunar(fromJd).year;
  const y1 = jdToLunar(toJd).year;
  for (let y = y0; y <= y1; y++) {
    if (spec.year != null && y < spec.year) continue;
    // Năm gốc: đúng ngày gốc (kể cả tháng nhuận), không áp policy.
    const months =
      y === spec.year
        ? [{ isLeap: !!spec.isLeapMonth, adjusted: false }]
        : lunarYearlyMonths(spec, y);
    for (const m of months) {
      const r = lunarDayJd(y, spec.month, m.isLeap, spec.day, policy);
      if (!r || r.jd < fromJd || r.jd > toJd) continue;
      const anniversary = spec.year != null ? y - spec.year : null;
      out.push(makeOccurrence(r.jd, anniversary, r.adjusted || m.adjusted));
    }
  }
  return out;
}

function solarDayJd(
  year: number,
  month: number,
  day: number,
  feb29: Feb29Policy,
  clamp: boolean,
): { jd: number; adjusted: boolean } | null {
  const len = daysInSolarMonth(year, month);
  if (day <= len) return { jd: solarToJd({ year, month, day }), adjusted: false };
  if (month === 2 && day === 29) {
    return feb29 === "feb28"
      ? { jd: solarToJd({ year, month: 2, day: 28 }), adjusted: true }
      : { jd: solarToJd({ year, month: 3, day: 1 }), adjusted: true };
  }
  // Hằng tháng ngày 31 → ngày cuối tháng.
  return clamp ? { jd: solarToJd({ year, month, day: len }), adjusted: true } : null;
}

function solarOccurrences(spec: RecurringSpec, fromJd: number, toJd: number): Occurrence[] {
  const feb29 = spec.feb29Policy ?? "feb28";
  const out: Occurrence[] = [];
  const from = jdToSolar(fromJd);
  const to = jdToSolar(toJd);

  if (spec.recurrence === "once") {
    if (spec.year == null) return out;
    const r = solarDayJd(spec.year, spec.month, spec.day, feb29, false);
    if (r && r.jd >= fromJd && r.jd <= toJd) out.push(makeOccurrence(r.jd, 0, r.adjusted));
    return out;
  }

  if (spec.recurrence === "monthly") {
    let y = from.year;
    let m = from.month;
    while (y < to.year || (y === to.year && m <= to.month)) {
      const r = solarDayJd(y, m, spec.day, feb29, true);
      if (r && r.jd >= fromJd && r.jd <= toJd) out.push(makeOccurrence(r.jd, null, r.adjusted));
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
    return out;
  }

  for (let y = from.year; y <= to.year; y++) {
    if (spec.year != null && y < spec.year) continue;
    const r = solarDayJd(y, spec.month, spec.day, feb29, false);
    if (!r || r.jd < fromJd || r.jd > toJd) continue;
    out.push(makeOccurrence(r.jd, spec.year != null ? y - spec.year : null, r.adjusted));
  }
  return out;
}

/** Ngày gốc (dương) của sự kiện nếu xác định được; dùng để bỏ các lần trước ngày gốc. */
export function originJd(spec: RecurringSpec): number | null {
  if (spec.year == null) return null;
  if (spec.calendar === "solar") {
    return (
      solarDayJd(spec.year, spec.month, spec.day, spec.feb29Policy ?? "feb28", true)?.jd ?? null
    );
  }
  return (
    lunarDayJd(spec.year, spec.month, !!spec.isLeapMonth, spec.day, spec.day30Policy ?? "use_29")
      ?.jd ?? null
  );
}

/** Mọi lần xảy ra trong [from, to] (bao gồm hai đầu), sắp theo thời gian. */
export function occurrencesBetween(
  spec: RecurringSpec,
  from: SolarDate,
  to: SolarDate,
): Occurrence[] {
  let fromJd = Math.max(solarToJd(from), RANGE_START);
  const toJd = Math.min(solarToJd(to), RANGE_END);
  if (spec.recurrence !== "once") {
    const origin = originJd(spec);
    if (origin !== null) fromJd = Math.max(fromJd, origin);
  }
  if (fromJd > toJd) return [];
  const list =
    spec.calendar === "lunar"
      ? lunarOccurrences(spec, fromJd, toJd)
      : solarOccurrences(spec, fromJd, toJd);
  return list.sort((a, b) => a.jd - b.jd);
}

/** Lần xảy ra gần nhất vào hoặc sau `onOrAfter`; null nếu không còn (vd sự kiện một lần đã qua). */
export function nextOccurrence(spec: RecurringSpec, onOrAfter: SolarDate): Occurrence | null {
  // Hằng năm: tìm trong 2 năm là đủ (cả trường hợp tháng nhuận/29-02 đã dời ngày).
  const horizon = spec.recurrence === "once" ? 365 * 200 : 800;
  const end = jdToSolar(Math.min(solarToJd(onOrAfter) + horizon, RANGE_END));
  return occurrencesBetween(spec, onOrAfter, end)[0] ?? null;
}
