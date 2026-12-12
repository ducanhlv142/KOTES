// Bảng màu giống bản web: bàn giấy xám lạnh, tờ lịch trắng, mực chàm, son (Chủ nhật/lễ), kim (âm lịch).
import { useColorScheme } from "react-native";

const light = {
  paper: "#eceef2",
  surface: "#ffffff",
  ink: "#1b2850",
  muted: "#5e6579",
  line: "#d8dbe3",
  son: "#c8102e",
  kim: "#9a6b12",
  kimSoft: "#f6eedb",
  sonSoft: "#fbe6e9",
};
const dark: typeof light = {
  paper: "#0c1222",
  surface: "#161e36",
  ink: "#eceae4",
  muted: "#9aa2ba",
  line: "#29324f",
  son: "#ff6b7a",
  kim: "#e3b85c",
  kimSoft: "#2b2819",
  sonSoft: "#3a1f2c",
};

export type Theme = typeof light;
export function useTheme(): Theme {
  return useColorScheme() === "dark" ? dark : light;
}
