// Quy tắc cho đăng nhập bằng Google.

interface GoogleProfile {
  email?: string | null;
  email_verified?: boolean | null;
  /** Tên miền Google Workspace, chỉ có ở tài khoản công ty/trường học. */
  hd?: unknown;
}

/**
 * Google có đang quản lý hộp thư này không (Gmail hoặc Workspace). Tài khoản Google mở bằng email
 * nơi khác chỉ chứng minh từng sở hữu email đó, nên không được tự ghép vào tài khoản KOTES có sẵn.
 */
export function googleOwnsEmail(p: GoogleProfile): boolean {
  if (!p.email || p.email_verified !== true) return false;
  return /@(gmail|googlemail)\.com$/i.test(p.email) || (typeof p.hd === "string" && p.hd !== "");
}

/**
 * Google chỉ trả về đúng địa chỉ đã đăng ký, và cookie kiểm tra nằm ở địa chỉ lúc bấm nút, nên phải
 * bấm ngay trên địa chỉ chính (AUTH_URL):
 * - "button": đang ở địa chỉ chính.
 * - "link": đang ở địa chỉ khác (vd localhost khi địa chỉ chính là *.ts.net), chuyển sang đó trước.
 * - "hidden": địa chỉ chính đổi mỗi lần chạy (trycloudflare) hoặc máy này không mở được (localhost).
 */
export function googleButton(host: string, authUrl: string): "button" | "link" | "hidden" {
  const main = new URL(authUrl);
  if (main.hostname.endsWith(".trycloudflare.com")) return "hidden";
  if (host === main.host) return "button";
  return main.hostname === "localhost" || main.hostname === "127.0.0.1" ? "hidden" : "link";
}
