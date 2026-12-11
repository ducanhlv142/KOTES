import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { env } from "@/lib/env";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  if ((await auth())?.user) redirect("/dashboard");
  const { sent } = await searchParams;
  const hasGoogle = Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-5xl font-extrabold tracking-tight text-son">KOTES</h1>
      <p className="text-muted">
        Nhắc lịch âm – dương cho ngày giỗ, sinh nhật và các dịp quan trọng.
      </p>
      {sent ? (
        <p role="status" className="rounded-lg bg-kim-soft p-3 text-sm">
          Đã gửi link đăng nhập. Hãy kiểm tra email của bạn.
        </p>
      ) : null}
      <form
        action={async (fd) => {
          "use server";
          await signIn("nodemailer", { email: String(fd.get("email")), redirectTo: "/dashboard" });
        }}
        className="flex flex-col gap-3"
      >
        <input
          name="email"
          type="email"
          required
          placeholder="email@vidu.com"
          aria-label="Email"
          className="rounded-md border border-line bg-surface px-3 py-2.5 text-base"
        />
        <button className="rounded-lg bg-son px-3 py-2.5 font-semibold text-white hover:opacity-90">
          Gửi link đăng nhập
        </button>
      </form>
      {hasGoogle ? (
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/dashboard" });
          }}
        >
          <button className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 font-medium hover:border-ink/40">
            Đăng nhập với Google
          </button>
        </form>
      ) : null}
    </main>
  );
}
