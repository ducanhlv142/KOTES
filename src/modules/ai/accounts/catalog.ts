// Các hãng AI người dùng tự nối trong Cài đặt. Dùng được cả ở client (không đụng tới khoá).

export const AI_PROVIDERS = ["openrouter", "chatgpt", "gemini", "anthropic", "openai"] as const;
export type AiProviderId = (typeof AI_PROVIDERS)[number];

export const PROVIDER_NAMES: Record<AiProviderId, string> = {
  openrouter: "OpenRouter",
  chatgpt: "ChatGPT",
  gemini: "Google Gemini",
  anthropic: "Claude",
  openai: "OpenAI API",
};

/**
 * Hãng chỉ nhận khoá: chưa cho app ngoài đăng nhập thẳng (Anthropic cấm dùng gói Claude trong app khác).
 * `url` là trang lấy khoá.
 */
export const KEY_PROVIDERS = {
  gemini: { url: "https://aistudio.google.com/apikey" },
  anthropic: { url: "https://console.anthropic.com/settings/keys" },
  openai: { url: "https://platform.openai.com/api-keys" },
} as const;
export type KeyProviderId = keyof typeof KEY_PROVIDERS;

export const isProvider = (v: unknown): v is AiProviderId =>
  (AI_PROVIDERS as readonly unknown[]).includes(v);
export const isKeyProvider = (v: unknown): v is KeyProviderId =>
  typeof v === "string" && Object.hasOwn(KEY_PROVIDERS, v);

export interface AiModel {
  id: string;
  name: string;
  /** Miễn phí: nhà cung cấp có thể giữ nội dung để cải thiện mô hình. */
  free?: boolean;
}

/** Mô hình đặt sẵn khi vừa nối xong. OpenRouter tự chọn một mô hình miễn phí hợp với yêu cầu. */
export const OPENROUTER_FREE = "openrouter/free";

export const OPENROUTER_URL = "https://openrouter.ai";
export const OPENAI_AUTH_URL = "https://auth.openai.com";
export const OPENAI_API_URL = "https://api.openai.com";
