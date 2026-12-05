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
      <h1 className="text-3xl font-semibold text-amber-900 dark:text-amber-200">KOTES</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Nhắc lịch âm – dương cho ngày giỗ, sinh nhật và các dịp quan trọng.
      </p>
      {sent ? (
        <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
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
          className="rounded-md border border-neutral-300 bg-transparent px-3 py-2"
        />
        <button className="rounded-md bg-amber-800 px-3 py-2 text-white hover:bg-amber-900">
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
          <button className="w-full rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800">
            Đăng nhập với Google
          </button>
        </form>
      ) : null}
    </main>
  );
}
