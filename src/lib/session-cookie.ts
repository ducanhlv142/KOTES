// Cookie phiên đăng nhập, dùng chung cho Auth.js và chỗ tự tạo phiên (tài khoản khách).

import { env } from "@/lib/env";

export const SECURE_COOKIES = env.AUTH_URL.startsWith("https://");
export const SESSION_COOKIE = `${SECURE_COOKIES ? "__Secure-" : ""}authjs.session-token`;
/** Phiên sống một năm kể từ lần dùng gần nhất: app nhắc giỗ mở vài tháng một lần vẫn phải còn. */
export const SESSION_SECONDS = 365 * 24 * 60 * 60;

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: SECURE_COOKIES,
  path: "/",
  maxAge,
});
