import { DarkTheme, Redirect, Stack, ThemeProvider, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect } from "react";
import { ActivityIndicator, AppState, View } from "react-native";
import { api, getToken } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { I18nProvider, useI18n, type Locale } from "@/lib/i18n";
import { syncLocalReminders } from "@/lib/local-reminders";
import { listenForResponses, renameAndroidChannels } from "@/lib/notifications";
import { useTheme } from "@/ui/theme";

function Gate() {
  const { ready, me, refresh } = useAuth();
  const t = useTheme();
  const path = usePathname();
  const { locale, t: m } = useI18n();
  useEffect(() => (me ? listenForResponses() : undefined), [me]);
  // Mỗi lần mở app: cập nhật lịch nhắc trên máy (sự kiện có thể vừa đổi trên web).
  const signedIn = me !== null;
  useEffect(() => {
    if (!signedIn) return;
    void syncLocalReminders();
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      void syncLocalReminders();
      refresh().catch(() => {}); // sang ngày mới thì "hôm nay" phải đổi theo
    });
    return () => sub.remove();
  }, [signedIn, refresh]);
  // Ngôn ngữ của app là chuẩn: máy chủ lưu khác thì cập nhật để lời nhắc gửi đúng ngôn ngữ.
  useEffect(() => {
    if (me && me.user.locale !== locale) api("/api/me", { method: "PATCH", json: { locale } }).catch(() => {});
  }, [me, locale]);
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: t.paper }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  if (!me && path !== "/signin" && path !== "/convert") return <Redirect href="/signin" />;
  // Đăng nhập xong thì vào trang chính. Người dùng sổ trên máy vẫn mở được /signin để đăng nhập.
  if (me && !me.user.local && path === "/signin") return <Redirect href="/" />;
  return (
    <Stack screenOptions={{ headerTintColor: t.accentInk, headerStyle: { backgroundColor: t.paper }, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.paper } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="signin" options={{ headerShown: false }} />
      <Stack.Screen name="events/[id]" options={{ title: m.screens.event }} />
      <Stack.Screen name="events/new" options={{ title: m.screens.newEvent, presentation: "modal" }} />
      <Stack.Screen name="auth" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  // Chỉ có giao diện tối, giống bản web.
  const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: "#080b12", card: "#0f131d", primary: "#7357ff", border: "#232939" },
  };
  const onLocale = useCallback((l: Locale) => {
    renameAndroidChannels();
    if (getToken())
      api("/api/me", { method: "PATCH", json: { locale: l } })
        .then(syncLocalReminders)
        .catch(() => {});
  }, []);
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <I18nProvider onChange={onLocale}>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
