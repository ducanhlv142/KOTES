// Mã liên kết Telegram ký HMAC (không cần lưu DB): <userId>_<hết hạn base36>_<chữ ký>.
// Vừa với giới hạn 64 ký tự [A-Za-z0-9_-] của tham số /start.

import { createHmac, timingSafeEqual } from "node:crypto";

const TTL_MS = 30 * 60_000;

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(`tg-link:${body}`).digest("base64url").slice(0, 22);
}

export function makeLinkCode(userId: string, secret: string, now = Date.now()): string {
  if (!/^[A-Za-z0-9]+$/.test(userId)) throw new Error("userId không hợp lệ cho mã Telegram");
  const body = `${userId}_${Math.floor((now + TTL_MS) / 1000).toString(36)}`;
  return `${body}_${sign(body, secret)}`;
}

export function verifyLinkCode(code: string, secret: string, now = Date.now()): string | null {
  const m = /^([A-Za-z0-9]+)_([0-9a-z]+)_([A-Za-z0-9_-]{22})$/.exec(code);
  if (!m) return null;
  const body = `${m[1]}_${m[2]}`;
  const expected = Buffer.from(sign(body, secret));
  const got = Buffer.from(m[3]);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  if (parseInt(m[2], 36) * 1000 < now) return null;
  return m[1];
}
