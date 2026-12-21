import { Tabs } from "expo-router/js-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ColorValue } from "react-native";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/ui/theme";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? (name.replace("-outline", "") as IconName) : name} size={22} color={color as string} />;
  };

export default function TabsLayout() {
  const t = useTheme();
  const { t: m } = useI18n();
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
      <Tabs.Screen name="index" options={{ title: m.tabs.today, tabBarIcon: icon("sunny-outline") }} />
      <Tabs.Screen name="calendar" options={{ title: m.tabs.calendar, tabBarIcon: icon("calendar-outline") }} />
      <Tabs.Screen name="events" options={{ title: m.tabs.events, tabBarIcon: icon("list-outline") }} />
      <Tabs.Screen name="convert" options={{ title: m.tabs.convert, tabBarIcon: icon("swap-horizontal-outline") }} />
      <Tabs.Screen name="settings" options={{ title: m.tabs.settings, tabBarIcon: icon("settings-outline") }} />
    </Tabs>
  );
}
