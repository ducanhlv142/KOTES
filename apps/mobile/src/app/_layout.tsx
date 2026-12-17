import { DarkTheme, Redirect, Stack, ThemeProvider, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/lib/auth";
import { listenForResponses } from "@/lib/notifications";
import { useTheme } from "@/ui/theme";

function Gate() {
  const { ready, me } = useAuth();
  const t = useTheme();
  const path = usePathname();
  useEffect(() => (me ? listenForResponses() : undefined), [me]);
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: t.paper }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  if (!me && path !== "/signin" && path !== "/convert") return <Redirect href="/signin" />;
  return (
    <Stack screenOptions={{ headerTintColor: t.accentInk, headerStyle: { backgroundColor: t.paper }, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.paper } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="signin" options={{ headerShown: false }} />
      <Stack.Screen name="events/[id]" options={{ title: "Sự kiện" }} />
      <Stack.Screen name="events/new" options={{ title: "Thêm sự kiện", presentation: "modal" }} />
    </Stack>
  );
}

export default function RootLayout() {
  // Chỉ có giao diện tối, giống bản web.
  const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: "#080b12", card: "#0f131d", primary: "#7357ff", border: "#232939" },
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ThemeProvider>
  );
}
