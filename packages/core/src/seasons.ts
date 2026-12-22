// Mùa lễ: giao diện KOTES đổi theo mùa (tuyết Giáng sinh, hoa mai Tết, đèn lồng Trung Thu…).
// Mỗi mùa gắn với một ngày lễ chính để đếm ngược. Mùa trùng nhau thì lấy mùa đứng trước trong
// SEASON_IDS (Tết quan trọng nhất).

import { jdToSolar, lunarToJd, solarToJd, solarToLunar, type SolarDate } from "./lunar";

export const SEASON_IDS = [
  "tet",
  "trung-thu",
  "vu-lan",
  "christmas",
  "new-year",
  "valentine",
  "women",
  "halloween",
] as const;
export type SeasonId = (typeof SEASON_IDS)[number];
export const isSeasonId = (v: unknown): v is SeasonId => SEASON_IDS.includes(v as SeasonId);

interface SolarWindow {
  kind: "solar";
  /** [tháng, ngày] bắt đầu và kết thúc, tính cả hai đầu. */
  from: [number, number];
  to: [number, number];
  /** Ngày lễ chính để đếm ngược. */
  peak: [number, number];
}
interface LunarWindow {
  kind: "lunar";
  from: [number, number];
  to: [number, number];
  peak: [number, number];
}

const WINDOWS: Record<SeasonId, (SolarWindow | LunarWindow)[]> = {
  // Từ Ông Công Ông Táo (23 tháng Chạp) tới Rằm tháng Giêng.
  tet: [
    { kind: "lunar", from: [12, 23], to: [12, 30], peak: [1, 1] },
    { kind: "lunar", from: [1, 1], to: [1, 15], peak: [1, 1] },
  ],
  "trung-thu": [{ kind: "lunar", from: [8, 1], to: [8, 15], peak: [8, 15] }],
  "vu-lan": [{ kind: "lunar", from: [7, 8], to: [7, 15], peak: [7, 15] }],
  christmas: [{ kind: "solar", from: [12, 1], to: [12, 26], peak: [12, 25] }],
  "new-year": [
    { kind: "solar", from: [12, 27], to: [12, 31], peak: [1, 1] },
    { kind: "solar", from: [1, 1], to: [1, 2], peak: [1, 1] },
  ],
  valentine: [{ kind: "solar", from: [2, 7], to: [2, 14], peak: [2, 14] }],
  // 8/3 và 20/10.
  women: [
    { kind: "solar", from: [3, 5], to: [3, 8], peak: [3, 8] },
    { kind: "solar", from: [10, 17], to: [10, 20], peak: [10, 20] },
  ],
  halloween: [{ kind: "solar", from: [10, 25], to: [10, 31], peak: [10, 31] }],
};

/** Ngày lễ chính của mỗi mùa (key trong vn-holidays.json), để lấy tên theo ngôn ngữ. */
export const SEASON_HOLIDAY: Record<SeasonId, string> = {
  tet: "tet-nguyen-dan",
  "trung-thu": "trung-thu",
  "vu-lan": "vu-lan",
  christmas: "giang-sinh",
  "new-year": "tet-duong-lich",
  valentine: "valentine",
  women: "quoc-te-phu-nu",
  halloween: "halloween",
};

const inRange = (m: number, d: number, from: [number, number], to: [number, number]) => {
  const v = m * 100 + d;
  return v >= from[0] * 100 + from[1] && v <= to[0] * 100 + to[1];
};

export interface SeasonNow {
  id: SeasonId;
  /** Ngày lễ chính (dương lịch) của mùa này. */
  peak: SolarDate;
  /** Số ngày tới ngày lễ chính (0 = hôm nay, âm = đã qua, vd Rằm tháng Giêng sau Tết). */
  daysToPeak: number;
}

/**
 * Mùa lễ đang diễn ra vào ngày này, hoặc null. Khi hai mùa trùng nhau (Tết và Valentine),
 * mùa đứng trước trong SEASON_IDS thắng; truyền `only` để chỉ xét một mùa.
 */
export function seasonOn(date: SolarDate, only?: SeasonId): SeasonNow | null {
  const jd = solarToJd(date);
  const lunar = solarToLunar(date);
  for (const id of only ? [only] : SEASON_IDS) {
    for (const w of WINDOWS[id]) {
      if (w.kind === "solar") {
        if (!inRange(date.month, date.day, w.from, w.to)) continue;
        // Mùa năm mới cuối tháng 12 đếm tới 1/1 năm sau.
        const year = w.peak[0] < w.from[0] ? date.year + 1 : date.year;
        const peakJd = solarToJd({ year, month: w.peak[0], day: w.peak[1] });
        return { id, peak: jdToSolar(peakJd), daysToPeak: peakJd - jd };
      }
      if (lunar.isLeap || !inRange(lunar.month, lunar.day, w.from, w.to)) continue;
      // Tháng Chạp đếm tới mùng 1 Tết năm âm sau.
      const ly = w.peak[0] < w.from[0] ? lunar.year + 1 : lunar.year;
      const peakJd = lunarToJd({ year: ly, month: w.peak[0], day: w.peak[1], isLeap: false });
      if (peakJd === null) continue;
      return { id, peak: jdToSolar(peakJd), daysToPeak: peakJd - jd };
    }
  }
  return null;
}

/** Lần gần nhất (từ hôm nay, trong 400 ngày) mùa `id` diễn ra, bỏ qua mùa khác trùng ngày. */
export function nextSeason(id: SeasonId, from: SolarDate): SeasonNow | null {
  const start = solarToJd(from);
  for (let i = 0; i < 400; i++) {
    const s = seasonOn(jdToSolar(start + i), id);
    if (s) return { ...s, daysToPeak: s.daysToPeak + i };
  }
  return null;
}
