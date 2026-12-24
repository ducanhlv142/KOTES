// Phần cookie của tài khoản khách. Chỉ gọi trong server action hoặc route handler.

import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { guestCookieValue, readGuestCookie } from "@/lib/guest";
import { cookieOptions, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/session-cookie";
import { createSession, findGuest } from "./service";

const GUEST_COOKIE = "kotes-guest";
const secret = () => env.AUTH_SECRET ?? "";

/** Bật mặc định; máy chủ công cộng muốn bắt buộc đăng nhập thì đặt GUEST_MODE=0. */
export const guestAllowed = env.GUEST_MODE !== "0" && Boolean(env.AUTH_SECRET);

/** Tài khoản khách mà trình duyệt này từng dùng (còn tồn tại). */
export async function rememberedGuest() {
  return findGuest(readGuestCookie((await cookies()).get(GUEST_COOKIE)?.value, secret()));
}

export async function openGuestSession(userId: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSession(userId), cookieOptions(SESSION_SECONDS));
  jar.set(GUEST_COOKIE, guestCookieValue(userId, secret()), cookieOptions(SESSION_SECONDS));
}

export async function forgetGuest() {
  (await cookies()).delete(GUEST_COOKIE);
}
