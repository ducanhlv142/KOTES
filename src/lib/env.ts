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
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:admin@example.com"),
});

// Biến để trống trong .env ("") coi như chưa đặt.
const raw = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
export const env = schema.parse(raw);

export const pushConfigured = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
