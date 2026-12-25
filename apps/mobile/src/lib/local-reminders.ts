// Tự hẹn giờ nhắc ngay trên điện thoại: tải danh sách lời nhắc sắp tới từ máy chủ rồi đặt lịch
// thông báo của hệ điều hành. Đặt xong thì vẫn nhắc khi máy chủ tắt hay máy mất mạng.
// Dùng khi bản app không gắn dự án EAS (không có dịch vụ đẩy).
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { androidChannel, isSoundId, soundFile } from "@kotes/core/sounds";
import { api, getToken, isLocal } from "./api";

const KEY = "kotes.localReminders";
/** iOS chỉ giữ 64 thông báo hẹn giờ mỗi app; Android giới hạn 500 báo thức. */
const LIMIT = Platform.OS === "ios" ? 60 : 200;

export const easProjectId = (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) || null;
/** Điện thoại tự hẹn giờ thay vì nhận thông báo đẩy: bản app không có dịch vụ đẩy, hoặc dùng không cần máy chủ. */
export const schedulesHere = () => !easProjectId || isLocal();

interface Upcoming {
  at: string;
  title: string;
  body: string;
  url: string;
  sound: string;
}

let running: Promise<number> | null = null;
let again = false;

async function run(): Promise<number> {
  // Tải trước rồi mới xóa lịch cũ: mất mạng thì giữ nguyên lịch đã đặt.
  const { items } = await api<{ items: Upcoming[] }>(`/api/me/reminders?limit=${LIMIT}`);
  await Notifications.cancelAllScheduledNotificationsAsync();
  let count = 0;
  for (const r of items) {
    const date = new Date(r.at);
    if (date.getTime() <= Date.now()) continue;
    const sound = isSoundId(r.sound) ? r.sound : "default";
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { url: r.url }, sound: soundFile(sound) ?? "default" },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        ...(Platform.OS === "android" ? { channelId: androidChannel(sound) } : {}),
      },
    });
    count++;
  }
  return count;
}

/** Đặt lại toàn bộ lịch nhắc. Gọi chồng nhau thì chạy thêm đúng một lượt sau cùng. */
async function reschedule(): Promise<number> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    let n = await run();
    while (again) {
      again = false;
      n = await run();
    }
    return n;
  })().finally(() => {
    running = null;
    again = false;
  });
  return running;
}

export async function enableLocalReminders(): Promise<number> {
  const n = await reschedule();
  await SecureStore.setItemAsync(KEY, "1");
  return n;
}

/** Cập nhật lịch nhắc nếu đã bật (mở app, thêm/sửa/xóa sự kiện, đổi cài đặt). Lỗi mạng thì bỏ qua. */
export async function syncLocalReminders(): Promise<void> {
  if (!schedulesHere() || !(getToken() || isLocal())) return;
  if ((await SecureStore.getItemAsync(KEY)) !== "1") return;
  await reschedule().catch(() => {});
}

export async function disableLocalReminders(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}
