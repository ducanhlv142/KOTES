// Link đăng nhập qua email chỉ dùng được một lần. Safari (khi dán link vào thanh địa chỉ),
// ứng dụng email và trình quét link hay tải trước link để xem thử, làm link hết hạn trước khi
// người dùng mở. Vì vậy link gửi đi trỏ tới trang /signin/verify, phải bấm nút mới đăng nhập.

/** Link callback thật của Auth.js, chỉ khi cùng máy chủ. */
export function callbackTarget(raw: string, origin: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.origin !== origin) return null;
    if (u.pathname === "/signin/verify")
      return callbackTarget(u.searchParams.get("u") ?? "", origin);
    if (!u.pathname.startsWith("/api/auth/callback/")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Link gửi cho người dùng: trang xác nhận, mang link callback trong tham số. */
export function confirmLink(callback: string): string {
  const u = new URL("/signin/verify", callback);
  u.searchParams.set("u", callback);
  return u.toString();
}
