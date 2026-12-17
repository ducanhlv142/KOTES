// Trăng đúng pha của ngày (tính trong @kotes/core/moon, giống bản web).

import Svg, { Circle, ClipPath, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";
import { moonIllumination, moonLitPath } from "@kotes/core/moon";

export function Moon({ phase, size = 120 }: { phase: number; size?: number }) {
  const r = 50;
  const lit = moonIllumination(phase);
  return (
    <Svg viewBox="-100 -100 200 200" width={size} height={size} accessibilityElementsHidden>
      <Defs>
        <RadialGradient id="halo" cx="0" cy="0" r="98" gradientUnits="userSpaceOnUse">
          <Stop offset="0.45" stopColor="#f3ecd8" stopOpacity={0.35 * lit + 0.05} />
          <Stop offset="1" stopColor="#7357ff" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="face" cx="-12" cy="-15" r="70" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#fffaf0" />
          <Stop offset="0.7" stopColor="#efe5cc" />
          <Stop offset="1" stopColor="#d8caa6" />
        </RadialGradient>
        <ClipPath id="lit">
          <Path d={moonLitPath(phase, r)} />
        </ClipPath>
      </Defs>
      <Circle r={98} fill="url(#halo)" />
      <Circle r={r} fill="#1a2030" />
      <Circle r={r} fill="none" stroke="rgba(255,255,255,0.06)" />
      <G clipPath="url(#lit)">
        <Circle r={r} fill="url(#face)" />
        <G fill="#c9b98f" opacity={0.35}>
          <Circle cx={-16} cy={-14} r={11} />
          <Circle cx={12} cy={-20} r={7} />
          <Circle cx={8} cy={10} r={13} />
          <Circle cx={-20} cy={18} r={6} />
          <Circle cx={26} cy={22} r={5} />
        </G>
      </G>
    </Svg>
  );
}
