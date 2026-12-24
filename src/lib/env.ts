import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().default("file:./dev.db"),
  AUTH_SECRET: z.string().min(1).optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  EMAIL_SERVER: z.string().optional(), // smtp://user:pass@host:587
  EMAIL_FROM: z.string().default("KOTES <no-reply@localhost>"),
  /** URL gốc để tạo link trong email, vd https://kotes.example.com */
  AUTH_URL: z.string().default("http://localhost:3000"),
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("claude-sonnet-5-5"),
  /** anthropic (mặc định) hoặc local: mô hình chạy cục bộ qua API kiểu OpenAI. */
  AI_PROVIDER: z.enum(["anthropic", "local"]).default("anthropic"),
  LOCAL_AI_URL: z.string().url().optional(),
  LOCAL_AI_MODEL: z.string().optional(),
  LOCAL_AI_KEY: z.string().optional(),
  /** Thư mục gói tri thức thêm (ngoài knowledge-packs/). */
  KNOWLEDGE_PACKS_DIR: z.string().optional(),
  LOCAL_EMBED_MODEL: z.string().optional(),
  /** Giới hạn mỗi người dùng: số lần gọi AI mỗi giờ / mỗi ngày. */
  AI_LIMIT_HOUR: z.coerce.number().int().positive().default(30),
  AI_LIMIT_DAY: z.coerce.number().int().positive().default(200),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  /** Tên bot không có @, để tạo link t.me/<bot>?start=… */
  TELEGRAM_BOT_USERNAME: z.string().optional(),
  /** Chuỗi bí mật Telegram gửi kèm mỗi webhook (header X-Telegram-Bot-Api-Secret-Token). */
  TELEGRAM_WEBHOOK_SECRET: z.string().optional(),
  /** Thư mục chứa gói Huyền học JSON */
  DIVINATION_PACKS_DIR: z.string().default("divination-packs"),
  /** Tùy chọn: access token Expo nếu bật "Enhanced push security" */
  EXPO_ACCESS_TOKEN: z.string().optional(),
  /** "0" = bắt buộc đăng nhập, tắt "Dùng luôn, không cần đăng nhập". */
  GUEST_MODE: z.string().optional(),
  /** "1" = người dùng không đăng nhập cũng gọi được AI (tốn tiền API của chủ máy chủ). */
  GUEST_AI: z.string().optional(),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:admin@example.com"),
});

// Biến để trống trong .env ("") coi như chưa đặt.
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
export const env = schema.parse(raw);

export const aiConfigured =
  env.AI_PROVIDER === "local"
    ? Boolean(env.LOCAL_AI_URL && env.LOCAL_AI_MODEL)
    : Boolean(env.ANTHROPIC_API_KEY);
export const telegramConfigured = Boolean(
  env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_BOT_USERNAME && env.TELEGRAM_WEBHOOK_SECRET,
);
/** Có máy chủ gửi mail thật; không có thì email chỉ in ra cửa sổ máy chủ. */
export const emailConfigured = Boolean(env.EMAIL_SERVER);
export const guestAi = env.GUEST_AI === "1";
export const pushConfigured = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
