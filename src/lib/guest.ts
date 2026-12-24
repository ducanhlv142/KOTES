// Dùng KOTES không cần đăng nhập. Mỗi trình duyệt có một "tài khoản khách": đầy đủ tính năng,
// chỉ khác là không có email thật. Đăng nhập sau đó thì dữ liệu được chuyển sang tài khoản thật.
// Hàm thuần, không đụng CSDL.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Đuôi .invalid được dành riêng (RFC 2606), không ai có hộp thư ở đây. */
const GUEST_DOMAIN = "guest.kotes.invalid";

export const newGuestEmail = () => `${randomBytes(12).toString("hex")}@${GUEST_DOMAIN}`;
export const isGuestEmail = (email: string | null | undefined): boolean =>
  !!email && email.toLowerCase().endsWith(`@${GUEST_DOMAIN}`);

const sign = (id: string, secret: string) =>
  createHmac("sha256", secret).update(`kotes-guest:${id}`).digest("base64url");

/** Giá trị cookie nhớ tài khoản khách của trình duyệt này. */
export const guestCookieValue = (userId: string, secret: string) =>
  `${userId}.${sign(userId, secret)}`;

/** id tài khoản khách trong cookie; null nếu thiếu hoặc bị sửa. */
export function readGuestCookie(value: string | undefined, secret: string): string | null {
  const i = value?.lastIndexOf(".") ?? -1;
  if (!value || i <= 0) return null;
  const id = value.slice(0, i);
  const given = Buffer.from(value.slice(i + 1));
  const want = Buffer.from(sign(id, secret));
  return given.length === want.length && timingSafeEqual(given, want) ? id : null;
}

/** Tên hiện ra màn hình: tên đã đặt, không có thì email; khách chưa đặt tên thì `guestLabel`. */
export const displayName = (
  u: { name: string | null; email: string | null },
  guestLabel: string,
): string => u.name || (isGuestEmail(u.email) || !u.email ? guestLabel : u.email);
