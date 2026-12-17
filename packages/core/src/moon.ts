// Pha Mặt Trăng tính thuần toán, không cần thư viện: dùng chung cho web và app điện thoại.
//
// Kinh độ hoàng đạo Mặt Trời và Mặt Trăng theo Jean Meeus, "Astronomical Algorithms"
// (chương 25 và các số hạng chính của chương 47). Sai số góc pha cỡ 0,1°, đủ cho hình trăng
// và tên pha. Test đối chiếu với astronomy-engine ở src/components/moon.test.ts.

import { jdFromDate } from "./lunar/astronomy";
import type { SolarDate } from "./lunar/types";

const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
const sin = (deg: number) => Math.sin(deg * RAD);

/** Góc pha (độ, 0 = sóc, 180 = vọng) tại ngày Julius `jd` (giờ TT ≈ UTC). */
export function moonPhaseAtJd(jd: number): number {
  const T = (jd - 2451545) / 36525;
  // Mặt Trời
  const L0 = 280.46646 + 36000.76983 * T;
  const Ms = 357.52911 + 35999.05029 * T;
  const C = (1.914602 - 0.004817 * T) * sin(Ms) + 0.019993 * sin(2 * Ms) + 0.000289 * sin(3 * Ms);
  const sun = L0 + C;
  // Mặt Trăng
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const E = 1 - 0.002516 * T;
  const terms: [number, number][] = [
    [6288774, sin(Mp)],
    [1274027, sin(2 * D - Mp)],
    [658314, sin(2 * D)],
    [213618, sin(2 * Mp)],
    [-185116, E * sin(M)],
    [-114332, sin(2 * F)],
    [58793, sin(2 * D - 2 * Mp)],
    [57066, E * sin(2 * D - M - Mp)],
    [53322, sin(2 * D + Mp)],
    [45758, E * sin(2 * D - M)],
    [-40923, E * sin(M - Mp)],
    [-34720, sin(D)],
    [-30383, E * sin(M + Mp)],
    [15327, sin(2 * D - 2 * F)],
    [-12528, sin(Mp + 2 * F)],
    [10980, sin(Mp - 2 * F)],
    [10675, sin(4 * D - Mp)],
    [10034, sin(3 * Mp)],
    [8548, sin(4 * D - 2 * Mp)],
  ];
  const moon = Lp + terms.reduce((s, [k, v]) => s + k * v, 0) / 1e6;
  return norm(moon - sun);
}

/** Góc pha lúc 19h giờ Việt Nam (12h UTC) của một ngày dương lịch. */
export function moonPhase(d: SolarDate): number {
  return moonPhaseAtJd(jdFromDate(d.day, d.month, d.year));
}

/** Tỉ lệ đĩa trăng được chiếu sáng (0–1). */
export function moonIllumination(phase: number): number {
  return (1 - Math.cos(phase * RAD)) / 2;
}

export type MoonName =
  | "new"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "full"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

/** Tên pha: mỗi pha chính chiếm ±12°, còn lại là lưỡi liềm hoặc khuyết. */
export function moonName(phase: number): MoonName {
  const p = norm(phase);
  if (p < 12 || p >= 348) return "new";
  if (p < 78) return "waxingCrescent";
  if (p < 102) return "firstQuarter";
  if (p < 168) return "waxingGibbous";
  if (p < 192) return "full";
  if (p < 258) return "waningGibbous";
  if (p < 282) return "lastQuarter";
  return "waningCrescent";
}

/** Tên pha tiếng Việt. */
export const MOON_NAME_VI: Record<MoonName, string> = {
  new: "Trăng non",
  waxingCrescent: "Trăng lưỡi liềm đầu tháng",
  firstQuarter: "Trăng thượng huyền",
  waxingGibbous: "Trăng khuyết đầu tháng",
  full: "Trăng tròn",
  waningGibbous: "Trăng khuyết cuối tháng",
  lastQuarter: "Trăng hạ huyền",
  waningCrescent: "Trăng lưỡi liềm cuối tháng",
};

/**
 * Đường SVG của phần sáng, tâm (0,0), bán kính r: nửa đĩa phía sáng + cung elip của
 * đường phân sáng tối. Nhìn từ Bắc bán cầu: nửa đầu tháng sáng bên phải.
 */
export function moonLitPath(phase: number, r: number): string {
  const p = norm(phase);
  const rx = Math.abs(Math.cos(p * RAD)) * r;
  const waxing = p < 180;
  const gibbous = p > 90 && p < 270;
  const rim = `A ${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}`;
  const sweep = waxing ? (gibbous ? 1 : 0) : gibbous ? 0 : 1;
  return `M 0 ${-r} ${rim} A ${rx} ${r} 0 0 ${sweep} 0 ${-r} Z`;
}
