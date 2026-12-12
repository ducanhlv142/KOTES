import { Tabs } from "expo-router/js-tabs";
import { Text, type ColorValue } from "react-native";
import { useTheme } from "@/ui/theme";

const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.son,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Hôm nay", tabBarIcon: icon("☀") }} />
      <Tabs.Screen name="calendar" options={{ title: "Lịch", tabBarIcon: icon("▦") }} />
      <Tabs.Screen name="events" options={{ title: "Sự kiện", tabBarIcon: icon("☰") }} />
      <Tabs.Screen name="convert" options={{ title: "Đổi ngày", tabBarIcon: icon("⇄") }} />
      <Tabs.Screen name="settings" options={{ title: "Cài đặt", tabBarIcon: icon("⚙") }} />
    </Tabs>
  );
}
