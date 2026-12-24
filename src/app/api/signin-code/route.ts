import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { CODE_TRY, take } from "@/lib/rate-limit";
import { safeNext } from "@/lib/safe-next";
import { callbackPathFor, consumeSigninCode, normalizeCode } from "@/modules/account/code";

/**
 * POST từ form nhập mã 6 số: đúng mã thì chuyển sang link callback dùng một lần của Auth.js,
 * nên mọi bước sau (tạo tài khoản, ghép dữ liệu khách, cookie) giống hệt bấm link trong email.
 */
export async function POST(req: Request) {
  const go = (path: string) =>
    new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
  // Chỉ nhận từ trang đăng nhập của chính KOTES (chặn trang khác tự gửi form thay người dùng).
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return go("/signin");

  let email = "";
  let next = "/dashboard";
  try {
    const v = JSON.parse((await cookies()).get("kotes-signin")?.value ?? "null");
    email = typeof v?.email === "string" ? v.email : "";
    next = safeNext(v?.next);
  } catch {
    // cookie hỏng: xin mã lại
  }
  if (!email) return go("/signin?error=code");
  const code = normalizeCode(String((await req.formData()).get("code") ?? ""));
  if (!code) return go("/signin?sent=1&error=code");
  if (!take(`signin:code:${email}`, CODE_TRY).ok) return go("/signin?sent=1&error=code-limit");
  if (!(await consumeSigninCode(email, code))) return go("/signin?sent=1&error=code");
  return go(await callbackPathFor(email, new URL(next, env.AUTH_URL).toString()));
}
