// Bảng màu giống bản web: giấy trắng, mực chàm, đỏ son (Chủ nhật/lễ), vàng kim (mùng 1/Rằm).
import { useColorScheme } from "react-native";

const light = {
  paper: "#f6f6f2",
  surface: "#ffffff",
  ink: "#1e2a4a",
  muted: "#646b80",
  line: "#dcdad2",
  son: "#c8102e",
  kim: "#9a6b12",
  kimSoft: "#f4ead4",
  sonSoft: "#fbe5e8",
};
const dark: typeof light = {
  paper: "#0f1528",
  surface: "#172039",
  ink: "#ebe9e2",
  muted: "#9aa1b8",
  line: "#2a3454",
  son: "#ff6b7a",
  kim: "#e3b85c",
  kimSoft: "#2c2a26",
  sonSoft: "#3a2030",
};

export type Theme = typeof light;
export function useTheme(): Theme {
  return useColorScheme() === "dark" ? dark : light;
}
