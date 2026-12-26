// Tìm ngày hợp một việc: loại ngày phạm điều kiêng rõ ràng, chấm điểm phần còn lại, luôn kèm lý do.

import { CHI, canChiYear, getDayInfo, solarToLunar, type SolarDate } from "@/core/lunar";
import { addDays } from "@/core/recurrence";
import {
  chiRelation,
  hoangOc,
  kimLau,
  tamTaiYears,
} from "@/modules/divination/systems/vn-calendar";
import { ACTIVITIES, almanacOf, type AlmanacDay, type Taboo } from "./day";

export const PURPOSES = [
  "wedding",
  "engagement",
  "building",
  "moving",
  "opening",
  "contract",
  "buying",
  "travel",
  "worship",
  "grave",
] as const;
export type Purpose = (typeof PURPOSES)[number];

/** main: phải có trong "nên" mới là ngày đẹp, có trong "tránh" là loại. also: có thêm thì cộng điểm. */
const WORK: Record<Purpose, { main: string[]; also: string[] }> = {
  wedding: { main: ["嫁娶"], also: ["纳采", "订盟", "安床", "会亲友"] },
  engagement: { main: ["订盟", "纳采"], also: ["嫁娶", "会亲友"] },
  building: { main: ["动土", "起基", "修造"], also: ["竖柱", "上梁", "盖屋"] },
  moving: { main: ["入宅", "移徙"], also: ["安香", "安床", "出火"] },
  opening: { main: ["开市"], also: ["挂匾", "交易", "立券", "纳财"] },
  contract: { main: ["立券", "交易"], also: ["纳财", "开市"] },
  buying: { main: ["置产", "交易", "立券"], also: ["纳财"] },
  travel: { main: ["出行"], also: ["赴任", "会亲友"] },
  worship: { main: ["祭祀", "祈福"], also: ["酬神", "斋醮", "谢土", "开光"] },
  grave: { main: ["启钻", "安葬", "修坟"], also: ["破土", "立碑", "移柩"] },
};
const ids = (list: string[]) => list.map((zh) => ACTIVITIES.findIndex((a) => a.zh === zh));
const WORK_IDS = Object.fromEntries(
  PURPOSES.map((p) => [p, { main: ids(WORK[p].main), also: ids(WORK[p].also) }]),
) as Record<Purpose, { main: number[]; also: number[] }>;

export interface Who {
  name: string;
  /** Địa chi năm sinh, 0 = Tý. */
  chi: number;
}

export type Reason =
  | { k: "should"; good: true; ids: number[] }
  | { k: "goodDay" | "badDay"; good: boolean; god: string }
  | { k: "truc"; good: boolean; truc: string }
  | { k: "star"; good: boolean; star: string }
  | { k: Taboo; good: false }
  | { k: "match"; good: true; name: string };

export interface Pick {
  solar: SolarDate;
  day: AlmanacDay;
  score: number;
  level: "best" | "good" | "ok";
  reasons: Reason[];
}

/** null: ngày này loại hẳn cho việc đang hỏi. */
export function judge(
  day: AlmanacDay,
  purpose: Purpose,
  who: Who[],
): Omit<Pick, "solar" | "day"> | null {
  const w = WORK_IDS[purpose];
  const main = w.main.filter((i) => day.should.includes(i));
  // Có việc chính nào bị ghi "tránh", mọi việc đều kỵ, hoặc xung tuổi người trong cuộc thì bỏ.
  if (day.allBad || !main.length || w.main.some((i) => day.avoid.includes(i))) return null;
  if (who.some((p) => p.chi === day.clash)) return null;
  const reasons: Reason[] = [];
  let score = 2 + main.length;
  const also = w.also.filter((i) => day.should.includes(i));
  score += Math.min(also.length, 2) * 0.5;
  reasons.push({ k: "should", good: true, ids: [...main, ...also] });
  score += day.goodDay ? 2 : -1;
  reasons.push({ k: day.goodDay ? "goodDay" : "badDay", good: day.goodDay, god: day.god });
  if (day.trucTone !== "neutral") {
    score += day.trucTone === "good" ? 1 : -1.5;
    reasons.push({ k: "truc", good: day.trucTone === "good", truc: day.truc });
  }
  score += day.star.good ? 1 : -0.5;
  reasons.push({ k: "star", good: day.star.good, star: day.star.vi });
  for (const t of day.taboos) {
    // Cúng tế không kiêng Tam Nương, Nguyệt Kỵ; các việc khác thì trừ nặng.
    score -= purpose === "worship" ? 0.5 : 2.5;
    reasons.push({ k: t, good: false });
  }
  for (const p of who) {
    const r = chiRelation(p.chi, day.chi);
    if (r.score > 0) {
      score += 1;
      reasons.push({ k: "match", good: true, name: p.name });
    }
  }
  return { score, level: score >= 6 ? "best" : score >= 4 ? "good" : "ok", reasons };
}

export function findDays(p: {
  from: SolarDate;
  days: number;
  purpose: Purpose;
  who: Who[];
  weekendOnly?: boolean;
  limit?: number;
}): Pick[] {
  const out: Pick[] = [];
  for (let i = 0; i < p.days; i++) {
    const solar = addDays(p.from, i);
    const info = getDayInfo(solar);
    if (p.weekendOnly && info.weekday !== 0 && info.weekday !== 6) continue;
    const day = almanacOf(info);
    const j = judge(day, p.purpose, p.who);
    if (j && j.score > 1) out.push({ solar, day, ...j });
  }
  // Điểm cao trước, bằng điểm thì ngày gần hơn trước (sort giữ thứ tự).
  return out.sort((a, b) => b.score - a.score).slice(0, p.limit ?? 8);
}

/** Địa chi tuổi theo năm âm lịch: sinh đầu năm dương, trước Tết thì vẫn tính năm cũ. */
export function birthChi(p: {
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
  birthCalendar: string | null;
}): { chi: number; year: number } | null {
  if (!p.birthYear) return null;
  let year = p.birthYear;
  if (p.birthCalendar !== "lunar" && p.birthMonth && p.birthDay)
    year = solarToLunar({ year, month: p.birthMonth, day: p.birthDay }).year;
  return { chi: CHI.indexOf(canChiYear(year).chi as (typeof CHI)[number]), year };
}

export type YearNote = { k: "kimLau" | "hoangOc" | "tamTai"; name: string; year: number };

/** Hạn năm hay được hỏi kèm: Kim Lâu cho cưới và làm nhà, Hoang Ốc và Tam Tai cho làm nhà. */
export function yearNotes(
  purpose: Purpose,
  people: { name: string; year: number; chi: number }[],
  lunarYear: number,
): YearNote[] {
  if (purpose !== "wedding" && purpose !== "building") return [];
  return people.flatMap(({ name, year, chi }) => {
    const age = lunarYear - year + 1;
    if (age < 1) return [];
    const out: YearNote[] = [];
    if (kimLau(age)) out.push({ k: "kimLau", name, year: lunarYear });
    if (purpose === "building") {
      if (age >= 10 && !hoangOc(age).good) out.push({ k: "hoangOc", name, year: lunarYear });
      const now = CHI.indexOf(canChiYear(lunarYear).chi as (typeof CHI)[number]);
      if (tamTaiYears(chi).includes(now)) out.push({ k: "tamTai", name, year: lunarYear });
    }
    return out;
  });
}
