// Trăng vẽ bằng SVG theo đúng pha của ngày (tính thiên văn trong @kotes/core/moon, không đoán theo ngày âm).

import { moonIllumination, moonLitPath, moonPhase } from "@kotes/core/moon";

export { moonName, type MoonName } from "@kotes/core/moon";

/** Góc pha Mặt Trăng (0 = sóc, 180 = vọng) lúc 19h giờ Việt Nam của ngày dương. */
export const moonPhaseOn = moonPhase;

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
  const lit = moonIllumination(phase);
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
          <path d={moonLitPath(phase, r)} />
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
