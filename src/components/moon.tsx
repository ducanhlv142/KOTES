// Trăng vẽ bằng SVG theo đúng pha của ngày (tính bằng astronomy-engine, không đoán theo ngày âm).

import * as Astro from "astronomy-engine";

/** Góc pha Mặt Trăng (0 = sóc, 180 = vọng) lúc 19h giờ Việt Nam của ngày dương. */
export function moonPhaseOn(d: { year: number; month: number; day: number }): number {
  return Astro.MoonPhase(new Date(Date.UTC(d.year, d.month - 1, d.day, 12)));
}

/** Đường bao phần sáng: nửa đĩa phía sáng + cung elip của đường phân sáng tối. */
function litPath(phase: number, r: number): string {
  const p = ((phase % 360) + 360) % 360;
  const rx = Math.abs(Math.cos((p * Math.PI) / 180)) * r;
  const waxing = p < 180; // nửa đầu tháng: sáng bên phải (nhìn từ Bắc bán cầu)
  const gibbous = p > 90 && p < 270;
  const top = `0 ${-r}`;
  const bottom = `0 ${r}`;
  const rim = waxing ? `A ${r} ${r} 0 0 1 ${bottom}` : `A ${r} ${r} 0 0 0 ${bottom}`;
  const sweep = waxing ? (gibbous ? 1 : 0) : gibbous ? 0 : 1;
  return `M ${top} ${rim} A ${rx} ${r} 0 0 ${sweep} ${top} Z`;
}

export function Moon({
  phase,
  size = 120,
  className,
  label,
}: {
  phase: number;
  size?: number;
  className?: string;
  label?: string;
}) {
  const r = 50;
  const lit = (1 - Math.cos((phase * Math.PI) / 180)) / 2; // tỉ lệ được chiếu sáng
  const id = `m${Math.round(phase * 10)}`;
  return (
    <svg
      viewBox="-100 -100 200 200"
      width={size}
      height={size}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0.45" stopColor="#f3ecd8" stopOpacity={0.35 * lit + 0.05} />
          <stop offset="1" stopColor="#7357ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-face`} cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor="#efe5cc" />
          <stop offset="1" stopColor="#d8caa6" />
        </radialGradient>
        <clipPath id={`${id}-lit`}>
          <path d={litPath(phase, r)} />
        </clipPath>
      </defs>
      <circle r="98" fill={`url(#${id}-halo)`} />
      {/* phần tối vẫn hơi thấy (ánh đất) */}
      <circle r={r} fill="#1a2030" />
      <circle r={r} fill="none" stroke="rgb(255 255 255 / 0.06)" />
      <g clipPath={`url(#${id}-lit)`}>
        <circle r={r} fill={`url(#${id}-face)`} />
        {/* vài vết "biển" trên mặt trăng */}
        <g fill="#c9b98f" opacity="0.35">
          <circle cx="-16" cy="-14" r="11" />
          <circle cx="12" cy="-20" r="7" />
          <circle cx="8" cy="10" r="13" />
          <circle cx="-20" cy="18" r="6" />
          <circle cx="26" cy="22" r="5" />
        </g>
      </g>
    </svg>
  );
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

/** Tên pha theo góc: mỗi pha chính chiếm ±12°, còn lại là lưỡi liềm hoặc khuyết. */
export function moonName(phase: number): MoonName {
  const p = ((phase % 360) + 360) % 360;
  if (p < 12 || p >= 348) return "new";
  if (p < 78) return "waxingCrescent";
  if (p < 102) return "firstQuarter";
  if (p < 168) return "waxingGibbous";
  if (p < 192) return "full";
  if (p < 258) return "waningGibbous";
  if (p < 282) return "lastQuarter";
  return "waningCrescent";
}
