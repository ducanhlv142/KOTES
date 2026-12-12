// Tóm tắt "lịch vạn niên" cho tờ lịch hôm nay: ngày hoàng đạo/hắc đạo, trực, giờ hoàng đạo.

import { CHI, type DayInfo } from "@/core/lunar";
import { godOf, goodHours, solarMonthChi, trucOf } from "./systems/vn-calendar";

export interface Almanac {
  god: string;
  goodDay: boolean;
  truc: string;
  /** Giờ hoàng đạo, vd { chi: "Tý", range: "23h–01h" }. */
  hours: { chi: string; range: string }[];
}

export function almanacOf(info: DayInfo): Almanac {
  const dayChi = CHI.indexOf(info.dayCanChi.chi as (typeof CHI)[number]);
  const god = godOf(solarMonthChi(info.jd), dayChi);
  return {
    god: god.name,
    goodDay: god.good,
    truc: trucOf(info.jd),
    hours: goodHours(dayChi)
      .filter((h) => h.god.good)
      .map(({ chi, range }) => ({ chi, range })),
  };
}
