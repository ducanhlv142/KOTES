// Lưới lịch tháng (tuần bắt đầu thứ hai), kèm ngày âm cho từng ô.

import {
  daysInSolarMonth,
  jdToLunar,
  jdToSolar,
  solarToJd,
  type LunarDate,
  type SolarDate,
} from "@/core/lunar";
import { toIso } from "@/core/recurrence";

export interface MonthCell {
  solar: SolarDate;
  iso: string;
  jd: number;
  lunar: LunarDate;
  /** 0 = Chủ nhật */
  weekday: number;
  inMonth: boolean;
}

export function monthGrid(year: number, month: number): MonthCell[][] {
  const first = solarToJd({ year, month, day: 1 });
  const last = first + daysInSolarMonth(year, month) - 1;
  const weekdayOf = (jd: number) => (jd + 1) % 7;
  // Lùi về thứ hai gần nhất, tiến tới chủ nhật gần nhất.
  const start = first - ((weekdayOf(first) + 6) % 7);
  const end = last + ((7 - weekdayOf(last)) % 7);
  const weeks: MonthCell[][] = [];
  for (let jd = start; jd <= end; jd++) {
    if ((jd - start) % 7 === 0) weeks.push([]);
    const solar = jdToSolar(jd);
    weeks[weeks.length - 1].push({
      solar,
      iso: toIso(solar),
      jd,
      lunar: jdToLunar(jd),
      weekday: weekdayOf(jd),
      inMonth: solar.month === month,
    });
  }
  return weeks;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}
