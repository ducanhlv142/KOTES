// "Đêm trăng KUVKO", giống bản web: nền đêm như logo, tím logo làm màu nhấn,
// đỏ son cho Chủ nhật và ngày lễ, vàng kim cho âm lịch. Chỉ có giao diện tối.

const night = {
  paper: "#080b12",
  surface: "#0f131d",
  surface2: "#161b29",
  ink: "#edeff5",
  muted: "#8c93a8",
  line: "#232939",
  hairline: "rgba(255,255,255,0.07)",
  accent: "#7357ff",
  accentInk: "#b4a6ff",
  accentSoft: "rgba(115,87,255,0.16)",
  son: "#ff5c70",
  sonSoft: "#3a1520",
  kim: "#e9be6a",
  kimSoft: "#2a2214",
  moon: "#f3ecd8",
};

export type Theme = typeof night;

export function useTheme(): Theme {
  return night;
}

/** Dải màu của gáy lịch và nút chính. */
export const GRADIENTS = {
  binding: ["#6447f5", "#9a5cff", "#ff5c70"] as const,
  primary: ["#8268ff", "#6447f5"] as const,
  sky: ["rgba(115,87,255,0.22)", "rgba(115,87,255,0)"] as const,
};
