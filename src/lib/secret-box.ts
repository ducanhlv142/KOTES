// Mã hoá khoá và token của người dùng trước khi ghi vào cơ sở dữ liệu (AES-256-GCM).
// Khoá mã hoá suy ra từ AUTH_SECRET: ai chỉ lấy được file cơ sở dữ liệu thì không đọc được.

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { env } from "./env";

const keyFor = (purpose: string, secret: string) =>
  Buffer.from(hkdfSync("sha256", secret, "kotes", purpose, 32));

function requireSecret(): string {
  if (!env.AUTH_SECRET) throw new Error("Cần AUTH_SECRET để lưu khoá AI");
  return env.AUTH_SECRET;
}

/** `purpose` tách khoá theo việc: chuỗi mã hoá cho việc này không dùng được cho việc khác. */
export function seal(value: unknown, purpose: string, secret = requireSecret()): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyFor(purpose, secret), iv);
  const body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

/** null nếu chuỗi hỏng, bị sửa, hoặc AUTH_SECRET đã đổi. */
export function unseal<T>(
  sealed: string | null | undefined,
  purpose: string,
  secret = requireSecret(),
): T | null {
  if (!sealed) return null;
  try {
    const raw = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", keyFor(purpose, secret), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}
