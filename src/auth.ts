import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { cookies, headers } from "next/headers";
import { isLocale, type Locale } from "@/core/i18n";
import { createTransport } from "nodemailer";
import { signinEmail } from "@/modules/notifications/signin-email";
import { confirmLink } from "@/lib/signin-link";
import { googleOwnsEmail } from "@/lib/google-signin";
import { take } from "@/lib/rate-limit";
import { SECURE_COOKIES, SESSION_SECONDS } from "@/lib/session-cookie";
import { isValidTimeZone } from "@/core/time/zone";
import { issueSigninCode } from "@/modules/account/code";
import { forgetGuest, rememberedGuest } from "@/modules/guest/cookies";
import { mergeGuest } from "@/modules/guest/service";

/**
 * Ngôn ngữ của email đăng nhập: ngôn ngữ đang chọn trên máy, rồi ngôn ngữ đã lưu của tài khoản,
 * rồi ngôn ngữ trình duyệt, cuối cùng tiếng Việt.
 */
async function emailLocale(email: string): Promise<Locale> {
  const fromCookie = await cookieLocale();
  if (fromCookie) return fromCookie;
  const user = await db.user.findUnique({ where: { email }, select: { locale: true } });
  if (isLocale(user?.locale) && user.locale !== "vi") return user.locale;
  return (await signupLocale()) ?? (isLocale(user?.locale) ? user.locale : "vi");
}

/** Ngôn ngữ đang chọn trên máy này (cookie của ô chọn ngôn ngữ). */
async function cookieLocale(): Promise<Locale | null> {
  try {
    const c = (await cookies()).get("kotes-locale")?.value;
    return isLocale(c) ? c : null;
  } catch {
    return null;
  }
}

/** Ngôn ngữ lúc đăng ký: ngôn ngữ đang chọn trên máy, không thì theo trình duyệt. */
async function signupLocale(): Promise<Locale | null> {
  try {
    const c = await cookieLocale();
    if (c) return c;
    const accept = (await headers()).get("accept-language") ?? "";
    for (const part of accept.split(",")) {
      const code = part.trim().slice(0, 2).toLowerCase();
      if (isLocale(code)) return code;
    }
  } catch {
    // Không ở trong request (script, test): giữ mặc định.
  }
  return null;
}

/** Múi giờ của máy (trang đăng nhập ghi vào cookie), để người ở nước ngoài không bị lệch ngày. */
export async function deviceTimezone(): Promise<string | null> {
  try {
    const tz = decodeURIComponent((await cookies()).get("kotes-tz")?.value ?? "");
    return tz && isValidTimeZone(tz) ? tz : null;
  } catch {
    return null;
  }
}

const providers = [];
if (env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
      // Ghép vào tài khoản đã tạo bằng link email cùng địa chỉ. An toàn vì tài khoản đó chỉ có khi
      // chủ hộp thư đã bấm link, và callback signIn bên dưới chỉ cho ghép email Google quản lý.
      allowDangerousEmailAccountLinking: true,
    }),
  );
}
// Magic link: nếu chưa cấu hình SMTP thì in link ra console (chỉ dùng dev).
providers.push(
  Nodemailer({
    server: env.EMAIL_SERVER ?? { jsonTransport: true },
    from: env.EMAIL_FROM,
    async sendVerificationRequest({ identifier, url, provider }) {
      // Gửi link tới trang xác nhận (bấm nút mới đăng nhập), để trình duyệt hay ứng dụng email
      // tải trước link không làm nó hết hạn.
      const link = confirmLink(url);
      // Chốt chặn thứ hai cho ai gọi thẳng /api/auth/signin/nodemailer, bỏ qua form đăng nhập.
      if (
        !take(`signin:send:${identifier.toLowerCase()}`, [
          { limit: 5, windowMs: 10 * 60_000 },
          { limit: 15, windowMs: 24 * 60 * 60_000 },
        ]).ok
      )
        throw new Error("Too many sign-in emails for this address");
      const code = await issueSigninCode(identifier);
      if (!env.EMAIL_SERVER) {
        console.log(
          `\n[KOTES] Đăng nhập ${identifier}\n  Mã: ${code}   (gõ vào ô mã trên trang đăng nhập)\n  Hoặc mở link: ${link}\n`,
        );
        return;
      }
      const { subject, text, html } = signinEmail(
        await emailLocale(identifier),
        link,
        new URL(url).host,
        code,
      );
      const result = await createTransport(provider.server).sendMail({
        to: identifier,
        from: provider.from,
        subject,
        text,
        html,
      });
      const failed = result.rejected.concat(result.pending ?? []).filter(Boolean);
      if (failed.length) throw new Error(`Email (${failed.join(", ")}) could not be sent`);
    },
  }),
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers,
  session: { strategy: "database", maxAge: SESSION_SECONDS },
  useSecureCookies: SECURE_COOKIES,
  // Auth.js nối thêm "?provider=…&type=email" vào verifyRequest, nên trang đăng nhập nhận biết
  // "đã gửi link" qua type=email thay vì tự đặt query.
  pages: { signIn: "/signin", verifyRequest: "/signin", error: "/signin" },
  events: {
    // Để lời nhắc gửi đúng ngôn ngữ người dùng thấy lúc đăng ký (worker đọc User.locale).
    async createUser({ user }) {
      const locale = await signupLocale();
      const timezone = await deviceTimezone();
      if (user.id && (locale || timezone))
        await db.user.update({
          where: { id: user.id },
          data: { ...(locale ? { locale } : {}), ...(timezone ? { timezone } : {}) },
        });
    },
    // Trước đó trình duyệt này dùng không đăng nhập: chuyển dữ liệu đã nhập vào tài khoản.
    async signIn({ user }) {
      try {
        const guest = user.id ? await rememberedGuest() : null;
        if (!guest || !user.id || guest.id === user.id) return;
        const moved = await mergeGuest(guest.id, user.id);
        await forgetGuest();
        // Trang Hôm nay báo một lần là dữ liệu đã sang tài khoản này.
        if (moved)
          (await cookies()).set("kotes-merged", "1", { path: "/", maxAge: 30, sameSite: "lax" });
      } catch (err) {
        // Không chặn đăng nhập; dữ liệu khách vẫn còn và được chuyển ở lần đăng nhập sau.
        console.error("Chưa chuyển được dữ liệu dùng không đăng nhập:", err);
      }
    },
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      if (!profile?.email || profile.email_verified !== true) return false;
      if (googleOwnsEmail(profile)) return true;
      const user = await db.user.findUnique({
        where: { email: profile.email },
        select: {
          accounts: { where: { provider: "google" }, select: { providerAccountId: true } },
        },
      });
      if (!user || user.accounts.some((a) => a.providerAccountId === account.providerAccountId))
        return true;
      return "/signin?error=OAuthAccountNotLinked";
    },
    session({ session, user }) {
      // Chỉ trả những gì cần. Mặc định có cả sessionToken: lộ ra cho script của trang qua
      // /api/auth/session, mất tác dụng của cookie httpOnly.
      return { expires: session.expires, user: { id: user.id, name: user.name } };
    },
  },
});
