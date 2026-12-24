// Mã đăng nhập 6 số, gửi kèm link trong email. Gõ thẳng vào nơi đang mở KOTES nên không dính
// chuyện link mở nhầm trình duyệt, bị tải trước, hay đổi địa chỉ. Bản băm nằm chung bảng
// VerificationToken với tiền tố "code:" (không cần thêm bảng).

import { createHash, randomBytes, randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const CODE_MINUTES = 15;
const secret = () => env.AUTH_SECRET ?? "";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const codeHash = (email: string, code: string) => sha(`code|${email}|${code}|${secret()}`);

export async function issueSigninCode(email: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const identifier = `code:${email}`;
  // Mỗi email chỉ một mã còn hiệu lực; xin mã mới thì mã cũ hết dùng.
  await db.verificationToken.deleteMany({ where: { identifier } });
  await db.verificationToken.create({
    data: {
      identifier,
      token: codeHash(email, code),
      expires: new Date(Date.now() + CODE_MINUTES * 60_000),
    },
  });
  return code;
}

/** Bỏ dấu cách, gạch ngang người dùng gõ kèm: "123 456" → "123456"; null nếu không phải 6 số. */
export function normalizeCode(raw: string): string | null {
  const s = raw.replace(/[\s-]/g, "");
  return /^\d{6}$/.test(s) ? s : null;
}

/** Đúng mã thì dùng luôn (xóa đi) và trả true. */
export async function consumeSigninCode(email: string, code: string): Promise<boolean> {
  const { count } = await db.verificationToken.deleteMany({
    where: {
      identifier: `code:${email}`,
      token: codeHash(email, code),
      expires: { gt: new Date() },
    },
  });
  return count === 1;
}

/** Tạo link callback dùng một lần của Auth.js, để đi tiếp đúng luồng đăng nhập bằng email. */
export async function callbackPathFor(email: string, callbackUrl: string): Promise<string> {
  const raw = randomBytes(32).toString("hex");
  await db.verificationToken.create({
    data: {
      identifier: email,
      token: sha(`${raw}${secret()}`),
      expires: new Date(Date.now() + 5 * 60_000),
    },
  });
  const q = new URLSearchParams({ callbackUrl, token: raw, email });
  return `/api/auth/callback/nodemailer?${q}`;
}
