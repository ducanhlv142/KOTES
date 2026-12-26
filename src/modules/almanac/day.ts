// Ngày tốt xấu theo tục lệ: gom hoàng đạo, trực, 28 sao, việc nên làm/nên tránh và ngày kiêng của một ngày.
// Bảng tra lấy từ gói tri thức k01-lich-van-nien (nguồn và giấy phép ghi trong gói).

import { CAN, CHI, getDayInfo, solarToLunar, type DayInfo, type SolarDate } from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import {
  godOf,
  goodHours,
  sexagenary,
  solarMonthChi,
  TRUC_BAD,
  TRUC_GOOD,
  trucOf,
} from "@/modules/divination/systems/vn-calendar";
import pack from "../../../knowledge-packs/k01-lich-van-nien.json";

const T = pack.tables;
const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface Activity {
  zh: string;
  vi: string;
  en: string;
  ja: string;
  ko: string;
}
export const ACTIVITIES: Activity[] = T.viec;
export const STARS: { zh: string; vi: string; good: boolean }[] = T["28-tu"];
const idOf = (zh: string) => ACTIVITIES.findIndex((a) => a.zh === zh);
/** "Mọi việc lớn không nên" và "ngoài mấy việc kể trên thì đừng làm": là lời dặn, không phải việc. */
export const ALL_BAD = idOf("诸事不宜");
export const OTHERS_BAD = idOf("馀事勿取");

/** Ngày kiêng dân gian. */
export type Taboo = "tamNuong" | "nguyetKy" | "nguyetTan" | "duongCong";

export interface AlmanacDay {
  solar: SolarDate;
  god: string;
  goodDay: boolean;
  truc: string;
  trucTone: "good" | "bad" | "neutral";
  star: { zh: string; vi: string; good: boolean };
  /** Chỉ số trong ACTIVITIES. */
  should: number[];
  avoid: number[];
  allBad: boolean;
  othersBad: boolean;
  taboos: Taboo[];
  /** Địa chi của ngày và chi tuổi bị xung (0 = Tý). */
  chi: number;
  clash: number;
  /** Giờ hoàng đạo, vd { chi: "Tý", range: "23h–01h" }. */
  hours: { chi: string; range: string }[];
  pengzu: string[];
}

const TAM_NUONG = new Set([3, 7, 13, 18, 22, 27]);
const NGUYET_KY = new Set([5, 14, 23]);
const DUONG_CONG = new Set((T["duong-cong"] as number[][]).map(([m, d]) => `${m}-${d}`));

/** 28 sao xoay vòng liên tục, không phụ thuộc tháng năm. */
export const starOf = (jd: number) => STARS[mod(jd + 11, 28)];

function taboosOf(info: DayInfo): Taboo[] {
  const { day, month } = info.lunar;
  const out: Taboo[] = [];
  if (TAM_NUONG.has(day)) out.push("tamNuong");
  if (NGUYET_KY.has(day)) out.push("nguyetKy");
  if (DUONG_CONG.has(`${month}-${day}`)) out.push("duongCong");
  if (day >= 29 && solarToLunar(addDays(info.solar, 1)).day === 1) out.push("nguyetTan");
  return out;
}

export function almanacOf(info: DayInfo): AlmanacDay {
  const chi = CHI.indexOf(info.dayCanChi.chi as (typeof CHI)[number]);
  const can = CAN.indexOf(info.dayCanChi.can as (typeof CAN)[number]);
  const month = solarMonthChi(info.jd);
  const pos = sexagenary(info.dayCanChi);
  const should = T.nen[month][pos];
  const avoid = T.kieng[month][pos];
  const real = (ids: number[]) => ids.filter((i) => i !== ALL_BAD && i !== OTHERS_BAD);
  const god = godOf(month, chi);
  const truc = trucOf(info.jd);
  return {
    solar: info.solar,
    god: god.name,
    goodDay: god.good,
    truc,
    trucTone: TRUC_GOOD.has(truc) ? "good" : TRUC_BAD.has(truc) ? "bad" : "neutral",
    star: starOf(info.jd),
    should: real(should),
    avoid: real(avoid).filter((i) => !should.includes(i)),
    allBad: should.includes(ALL_BAD) || avoid.includes(ALL_BAD),
    othersBad: should.includes(OTHERS_BAD) || avoid.includes(OTHERS_BAD),
    taboos: taboosOf(info),
    chi,
    clash: mod(chi + 6, 12),
    hours: goodHours(chi)
      .filter((h) => h.god.good)
      .map(({ chi: c, range }) => ({ chi: c, range })),
    pengzu: [T["banh-to"].can[can], T["banh-to"].chi[chi]],
  };
}

export const almanacOn = (d: SolarDate) => almanacOf(getDayInfo(d));

/** Nhìn nhanh trên lịch tháng: chỉ đánh dấu ngày rõ là đẹp hoặc rõ là nên tránh. */
export function markOf(a: AlmanacDay): "good" | "bad" | null {
  if (a.allBad || a.taboos.some((t) => t !== "nguyetTan")) return "bad";
  return a.goodDay && a.trucTone !== "bad" ? "good" : null;
}

/** Các tuổi (năm sinh) bị xung, gần đây nhất trước. */
export function clashYears(clash: number, year: number): number[] {
  const last = year - mod(year - 4 - clash, 12);
  return [1, 2, 3, 4, 5].map((k) => last - k * 12);
}
