import { env } from "@/lib/env";

export async function telegramApi<T = unknown>(
  method: string,
  body: Record<string, unknown>,
): Promise<T> {
  if (!env.TELEGRAM_BOT_TOKEN) throw new Error("Chưa cấu hình TELEGRAM_BOT_TOKEN");
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    result?: T;
    description?: string;
    error_code?: number;
  };
  if (!json.ok) {
    const err = new Error(`Telegram: ${json.description ?? res.status}`) as Error & {
      code?: number;
    };
    err.code = json.error_code ?? res.status;
    throw err;
  }
  return json.result as T;
}

export function sendTelegramText(chatId: string, text: string) {
  return telegramApi("sendMessage", {
    chat_id: chatId,
    text: text.slice(0, 4000),
    disable_web_page_preview: true,
  });
}
