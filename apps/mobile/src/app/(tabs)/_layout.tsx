import { Tabs } from "expo-router/js-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ColorValue } from "react-native";
import { useTheme } from "@/ui/theme";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? (name.replace("-outline", "") as IconName) : name} size={22} color={color as string} />;
  };

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.accentInk,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: "rgba(15,19,29,0.96)", borderTopColor: t.hairline },
        tabBarLabelStyle: { fontWeight: "600" },
        sceneStyle: { backgroundColor: t.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Hôm nay", tabBarIcon: icon("sunny-outline") }} />
      <Tabs.Screen name="calendar" options={{ title: "Lịch", tabBarIcon: icon("calendar-outline") }} />
      <Tabs.Screen name="events" options={{ title: "Sự kiện", tabBarIcon: icon("list-outline") }} />
      <Tabs.Screen name="convert" options={{ title: "Đổi ngày", tabBarIcon: icon("swap-horizontal-outline") }} />
      <Tabs.Screen name="settings" options={{ title: "Cài đặt", tabBarIcon: icon("settings-outline") }} />
    </Tabs>
  );
}
