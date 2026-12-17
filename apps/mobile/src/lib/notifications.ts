// Thông báo đẩy qua Expo: xin quyền, đăng ký token với máy chủ, nút "Nhắc lại sau 1 giờ" / "Đã chuẩn bị xong".
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { Platform } from "react-native";
import { androidChannel, SOUND_IDS, SOUND_NAME_VI, soundFile, type SoundId } from "@kotes/core/sounds";
import { api } from "./api";

/**
 * Android gắn âm thanh vào kênh thông báo và không cho đổi sau khi tạo,
 * nên mỗi âm thanh có một kênh riêng (máy chủ gửi kèm channelId tương ứng).
 */
async function ensureAndroidChannels() {
  if (Platform.OS !== "android") return;
  for (const id of SOUND_IDS) {
    await Notifications.setNotificationChannelAsync(androidChannel(id), {
      name: id === "default" ? "Lời nhắc" : `Lời nhắc: ${SOUND_NAME_VI[id]}`,
      importance: Notifications.AndroidImportance.HIGH,
      sound: soundFile(id) ?? "default",
    });
  }
}

/** Nghe thử: hiện ngay một thông báo trên máy với âm thanh đã chọn (không qua máy chủ). */
export async function previewSound(id: SoundId): Promise<void> {
  await ensureAndroidChannels();
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") throw new Error("Bạn chưa cho phép thông báo. Bật lại trong Cài đặt của máy.");
  await Notifications.scheduleNotificationAsync({
    content: { title: "Nghe thử âm thanh", body: SOUND_NAME_VI[id], sound: soundFile(id) ?? "default" },
    trigger: Platform.OS === "android" ? { channelId: androidChannel(id) } : null,
  });
}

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
  await ensureAndroidChannels();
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
