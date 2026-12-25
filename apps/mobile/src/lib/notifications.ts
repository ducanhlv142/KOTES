// Thông báo đẩy qua Expo: xin quyền, đăng ký token với máy chủ, nút "Nhắc lại sau 1 giờ" / "Đã chuẩn bị xong".
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { androidChannel, SOUND_IDS, soundFile, type SoundId } from "@kotes/core/sounds";
import { api } from "./api";
import { currentMessages } from "./i18n";
import { easProjectId, enableLocalReminders, schedulesHere, syncLocalReminders } from "./local-reminders";

/**
 * Android gắn âm thanh vào kênh thông báo và không cho đổi sau khi tạo,
 * nên mỗi âm thanh có một kênh riêng (máy chủ gửi kèm channelId tương ứng).
 */
async function ensureAndroidChannels() {
  if (Platform.OS !== "android") return;
  const m = currentMessages();
  for (const id of SOUND_IDS) {
    await Notifications.setNotificationChannelAsync(androidChannel(id), {
      name: id === "default" ? m.system.channel : m.system.channelWith(m.sounds.names[id]),
      importance: Notifications.AndroidImportance.HIGH,
      sound: soundFile(id) ?? "default",
    });
  }
}

/** Đổi ngôn ngữ thì đặt lại tên kênh thông báo Android (tên hiện trong Cài đặt của máy). */
export const renameAndroidChannels = () => ensureAndroidChannels().catch(() => {});

/** Nghe thử: hiện ngay một thông báo trên máy với âm thanh đã chọn (không qua máy chủ). */
export async function previewSound(id: SoundId): Promise<void> {
  await ensureAndroidChannels();
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  const m = currentMessages();
  if (status !== "granted") throw new Error(m.system.notAllowed);
  await Notifications.scheduleNotificationAsync({
    content: { title: m.sounds.previewTitle, body: m.sounds.names[id], sound: soundFile(id) ?? "default" },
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

export async function registerForPush(): Promise<{ ok: true; local?: number } | { ok: false; reason: string }> {
  const m = currentMessages();
  if (!schedulesHere() && !Device.isDevice) return { ok: false, reason: m.system.simulator };
  await ensureAndroidChannels();
  await Notifications.setNotificationCategoryAsync("reminder", [
    { identifier: "snooze", buttonTitle: m.system.snooze, options: { opensAppToForeground: false } },
    { identifier: "done", buttonTitle: m.system.done, options: { opensAppToForeground: false } },
  ]);
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return { ok: false, reason: m.system.notAllowed };
  if (!easProjectId || schedulesHere()) return { ok: true, local: await enableLocalReminders() };
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId: easProjectId });
  await api("/api/devices", { method: "POST", json: { token: data, platform: Platform.OS === "ios" ? "ios" : "android" } });
  return { ok: true };
}

/**
 * Vừa thêm sự kiện mà chưa từng bật thông báo: xin quyền luôn, đúng lúc người dùng hiểu vì sao cần.
 * Chỉ hỏi một lần; từ chối thì bật lại được trong Cài đặt.
 */
export async function offerReminders(): Promise<void> {
  const ASKED = "kotes.askedReminders";
  if (await SecureStore.getItemAsync(ASKED)) return syncLocalReminders();
  await SecureStore.setItemAsync(ASKED, "1");
  await registerForPush().catch((e: Error) => console.warn(`Chưa bật được lời nhắc: ${e.message}`));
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
