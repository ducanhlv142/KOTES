import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { cookies, headers } from "next/headers";
import { isLocale, type Locale } from "@/core/i18n";

/** Ngôn ngữ lúc đăng ký: ngôn ngữ đang chọn trên máy, không thì theo trình duyệt. */
async function signupLocale(): Promise<Locale | null> {
  try {
    const c = (await cookies()).get("kotes-locale")?.value;
    if (isLocale(c)) return c;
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

const providers = [];
if (env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) {
  providers.push(Google({ clientId: env.AUTH_GOOGLE_ID, clientSecret: env.AUTH_GOOGLE_SECRET }));
}
// Magic link: nếu chưa cấu hình SMTP thì in link ra console (chỉ dùng dev).
providers.push(
  Nodemailer({
    server: env.EMAIL_SERVER ?? { jsonTransport: true },
    from: env.EMAIL_FROM,
    ...(env.EMAIL_SERVER
      ? {}
      : {
          async sendVerificationRequest({ identifier, url }) {
            console.log(`\n[KOTES dev] Magic link cho ${identifier}:\n${url}\n`);
          },
        }),
  }),
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers,
  session: { strategy: "database" },
  // Auth.js nối thêm "?provider=…&type=email" vào verifyRequest, nên trang đăng nhập nhận biết
  // "đã gửi link" qua type=email thay vì tự đặt query.
  pages: { signIn: "/signin", verifyRequest: "/signin" },
  events: {
    // Để lời nhắc gửi đúng ngôn ngữ người dùng thấy lúc đăng ký (worker đọc User.locale).
    async createUser({ user }) {
      const locale = await signupLocale();
      if (user.id && locale && locale !== "vi")
        await db.user.update({ where: { id: user.id }, data: { locale } });
    },
  },
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
