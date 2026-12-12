// Thông báo đẩy qua Expo: xin quyền, đăng ký token với máy chủ, nút "Nhắc lại sau 1 giờ" / "Đã chuẩn bị xong".
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { Platform } from "react-native";
import { api } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush(): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!Device.isDevice) return { ok: false, reason: "Thông báo đẩy chỉ chạy trên máy thật, không chạy trên máy ảo." };
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Lời nhắc",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  await Notifications.setNotificationCategoryAsync("reminder", [
    { identifier: "snooze", buttonTitle: "Nhắc lại sau 1 giờ", options: { opensAppToForeground: false } },
    { identifier: "done", buttonTitle: "Đã chuẩn bị xong", options: { opensAppToForeground: false } },
  ]);
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return { ok: false, reason: "Bạn chưa cho phép thông báo. Bật lại trong Cài đặt của máy." };
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) return { ok: false, reason: "App chưa gắn với dự án EAS (chạy eas init)." };
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api("/api/devices", { method: "POST", json: { token: data, platform: Platform.OS === "ios" ? "ios" : "android" } });
  return { ok: true };
}

/** Xử lý khi người dùng bấm thông báo hoặc nút trên thông báo. Trả về hàm hủy. */
export function listenForResponses(): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener(async (r) => {
    const data = r.notification.request.content.data as { url?: string; dispatchId?: string };
    if (data.dispatchId && (r.actionIdentifier === "snooze" || r.actionIdentifier === "done")) {
      const json = r.actionIdentifier === "snooze" ? { action: "snooze", minutes: 60 } : { action: "done" };
      await api(`/api/dispatches/${encodeURIComponent(data.dispatchId)}`, { method: "POST", json }).catch(() => {});
      return;
    }
    const m = data.url?.match(/^\/events\/([^/?#]+)/);
    if (m) router.push({ pathname: "/events/[id]", params: { id: m[1] } });
    else router.push("/");
  });
  return () => sub.remove();
}
