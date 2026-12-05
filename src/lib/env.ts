import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().default("file:./dev.db"),
  AUTH_SECRET: z.string().min(1).optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  EMAIL_SERVER: z.string().optional(), // smtp://user:pass@host:587
  EMAIL_FROM: z.string().default("KOTES <no-reply@localhost>"),
});

export const env = schema.parse(process.env);
