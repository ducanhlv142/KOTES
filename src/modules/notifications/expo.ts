// Gửi thông báo tới app iOS/Android qua dịch vụ push của Expo (Expo chuyển tiếp sang APNs/FCM).

export interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  /** "default" hoặc tên file âm thanh đóng sẵn trong app (iOS). */
  sound?: string;
  /** Kênh Android; mỗi âm thanh một kênh (Android gắn âm thanh vào kênh). */
  channelId?: string;
  categoryId?: string;
}

export interface ExpoTicket {
  status: "ok" | "error";
  message?: string;
  details?: { error?: string };
}

export async function sendExpo(
  messages: ExpoMessage[],
  accessToken?: string,
): Promise<ExpoTicket[]> {
  if (messages.length === 0) return [];
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(messages),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Expo push lỗi ${res.status}`);
  const json = (await res.json()) as { data: ExpoTicket[] };
  return json.data;
}
