import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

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
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
