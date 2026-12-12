import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { env } from "@/lib/env";
import { getDayInfo } from "@/core/lunar";
import { proverbOf } from "@/core/proverbs";
import { todayIn } from "@/lib/dates";
import { formatLunar, WEEKDAYS } from "@/lib/vi";
import { cn } from "@/lib/utils";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; next?: string }>;
}) {
  const { sent, next } = await searchParams;
  // Chỉ cho phép quay lại đường dẫn nội bộ.
  const target =
    next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
      ? next
      : "/dashboard";
  if ((await auth())?.user) redirect(target);
  const hasGoogle = Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
  const info = getDayInfo(todayIn());
  const red = info.weekday === 0;

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-4xl items-center gap-10 p-6 md:grid-cols-2 md:gap-16">
      {/* Tờ lịch hôm nay, để người mới hiểu ngay app làm gì. */}
      <div className="sheet-stack mx-auto w-full max-w-xs pb-3" aria-hidden>
        <div className="overflow-hidden rounded-xl bg-surface text-center shadow-[0_18px_40px_-24px_rgb(27_40_80/0.5)]">
          <div className="binding h-3" />
          <p className="pt-3 text-sm font-semibold">
            Tháng {info.solar.month} năm {info.solar.year}
          </p>
          <p
            className={cn(
              "text-[7.5rem] leading-[0.85] font-extrabold tracking-[-0.07em] tabular-nums",
              red ? "text-son" : "text-ink",
            )}
          >
            {info.solar.day}
          </p>
          <p className="mt-1 text-lg font-bold">{WEEKDAYS[info.weekday]}</p>
          <div className="tear-line mx-4 my-3" />
          <p className="font-semibold text-kim first-letter:uppercase">{formatLunar(info.lunar)}</p>
          <p className="text-sm text-muted">Năm {info.yearCanChi.name}</p>
          <p className="mx-5 mt-3 border-t border-line py-3 text-sm text-muted italic">
            {proverbOf(info.jd)}
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <h1 className="text-5xl font-extrabold tracking-tight text-son">KOTES</h1>
        <p className="text-lg leading-relaxed text-pretty text-muted">
          Ngày giỗ, sinh nhật và lễ Tết theo cả âm lịch lẫn dương lịch. KOTES tự tính ngày mỗi năm
          và nhắc cả nhà trước khi tới.
        </p>
        {sent ? (
          <p role="status" className="rounded-lg bg-kim-soft p-3 text-sm">
            Đã gửi link đăng nhập. Hãy kiểm tra email của bạn.
          </p>
        ) : null}
        <form
          action={async (fd) => {
            "use server";
            await signIn("nodemailer", { email: String(fd.get("email")), redirectTo: target });
          }}
          className="flex flex-col gap-3"
        >
          <input
            name="email"
            type="email"
            required
            placeholder="email@vidu.com"
            aria-label="Email"
            className="rounded-lg border border-line bg-surface px-3 py-3 text-base"
          />
          <button className="rounded-lg bg-son px-3 py-3 font-semibold text-white hover:opacity-90">
            Gửi link đăng nhập
          </button>
        </form>
        {hasGoogle ? (
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: target });
            }}
          >
            <button className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 font-medium hover:border-ink/40">
              Đăng nhập với Google
            </button>
          </form>
        ) : null}
        <a
          href="/convert"
          className="text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          Đổi ngày âm dương không cần đăng nhập
        </a>
      </div>
    </main>
  );
}
