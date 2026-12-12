// Token cho app mobile/desktop. Lưu SHA-256 của token, token gốc chỉ trả về một lần.

import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function issueToken(userId: string, name: string): Promise<string> {
  const token = `kt_${randomBytes(32).toString("base64url")}`;
  await db.apiToken.create({
    data: { userId, name: name.slice(0, 60), tokenHash: hashToken(token) },
  });
  return token;
}

/** userId của token hợp lệ; cập nhật lastUsedAt tối đa mỗi giờ một lần. */
export async function userIdFromToken(token: string): Promise<string | null> {
  if (!token.startsWith("kt_")) return null;
  const row = await db.apiToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row) return null;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 3600_000) {
    await db.apiToken
      .update({ where: { id: row.id }, data: { lastUsedAt: new Date() } })
      .catch(() => {});
  }
  return row.userId;
}

export async function revokeToken(token: string) {
  await db.apiToken.deleteMany({ where: { tokenHash: hashToken(token) } });
}

/** Chỉ cho phép quay về app qua scheme riêng hoặc localhost (Tauri dev). */
export function allowedRedirect(redirect: string): boolean {
  try {
    const u = new URL(redirect);
    if (u.protocol === "kotes:" || u.protocol === "kotes-desktop:") return true;
    // Expo Go khi phát triển dùng exp://
    if (u.protocol === "exp:" && process.env.NODE_ENV !== "production") return true;
    return u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}
