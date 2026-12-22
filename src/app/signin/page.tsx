import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp, SIGNIN_EMAIL, SIGNIN_IP, take } from "@/lib/rate-limit";
import { auth, signIn } from "@/auth";
import { env } from "@/lib/env";
import { googleButton } from "@/lib/google-signin";
import { getDayInfo } from "@/core/lunar";
import { proverbOf } from "@/core/proverbs";
import { todayIn } from "@/lib/dates";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { LanguagePicker } from "@/components/language-picker";
import { PasteSignInLink } from "@/components/paste-signin-link";
import { Moon, moonPhaseOn } from "@/components/moon";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-mark";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    sent?: string;
    type?: string;
    next?: string;
    wait?: string;
    error?: string;
  }>;
}) {
  const sp = await searchParams;
  const { next } = sp;
  const sent = sp.sent === "1" || sp.type === "email";
  // Chỉ cho phép quay lại đường dẫn nội bộ.
  const target =
    next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
      ? next
      : "/dashboard";
  if ((await auth())?.user) redirect(target);
  const h = await headers();
  const google =
    env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
      ? googleButton(h.get("x-forwarded-host") ?? h.get("host") ?? "", env.AUTH_URL)
      : "hidden";
  const googleClass =
    "press block w-full rounded-lg border border-line bg-surface px-3 py-3 text-center font-semibold hover:border-ink/40";
  const { t, cal, locale } = await getI18n();
  const info = getDayInfo(todayIn());
  const red = info.weekday === 0;

  return (
    <main className="safe-page mx-auto grid min-h-dvh w-full max-w-4xl items-center gap-10 p-6 md:grid-cols-2 md:gap-16">
      {/* Tờ lịch hôm nay, để người mới hiểu ngay app làm gì. */}
      <div className="sheet-stack mx-auto w-full max-w-xs pb-3" aria-hidden>
        <div className="sheet-enter relative overflow-hidden rounded-2xl bg-surface text-center shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8),0_0_80px_-40px_rgb(115_87_255/0.5)]">
          <div className="binding h-2.5" />
          <Moon
            phase={moonPhaseOn(info.solar)}
            size={96}
            className="moon-float pointer-events-none absolute top-6 -right-5"
          />
          <p className="pt-3 text-sm font-semibold">
            {cal.monthTitle(info.solar.year, info.solar.month)}
          </p>
          <p
            className={cn(
              "text-[7.5rem] leading-[0.85] font-extrabold tracking-[-0.07em] tabular-nums",
              red ? "glow-son text-son" : "glow-ink text-ink",
            )}
          >
            {info.solar.day}
          </p>
          <p className="mt-1 text-lg font-bold">{cal.weekdays[info.weekday]}</p>
          <div className="tear-line mx-4 my-3" />
          <p className="font-semibold text-kim first-letter:uppercase">
            {cal.lunarLabeled(info.lunar)}
          </p>
          <p className="text-sm text-muted">
            {fmt(t.calendar.yearOf, { name: cal.canChi(info.yearCanChi) })}
          </p>
          {locale === "vi" ? (
            <p className="mx-5 mt-3 border-t border-line py-3 text-sm text-muted italic">
              {proverbOf(info.jd)}
            </p>
          ) : (
            <div className="h-4" />
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <h1 className="sr-only">KOTES</h1>
        <BrandLogo height={52} className="brand-in h-[52px] w-auto self-start" />
        <p className="text-lg leading-relaxed text-pretty text-muted">{t.signin.tagline}</p>
        {sent ? (
          <p role="status" className="rounded-lg bg-kim-soft p-3 text-sm">
            {t.signin.sent}
          </p>
        ) : null}
        {sp.error ? (
          <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
            {sp.error === "Verification"
              ? t.signin.errVerification
              : sp.error === "OAuthAccountNotLinked"
                ? t.signin.errNotLinked
                : t.signin.errGeneric}
          </p>
        ) : null}
        {sp.wait ? (
          <p role="alert" className="rounded-lg bg-son-soft p-3 text-sm text-son">
            {fmt(t.signin.limited, { minutes: Number(sp.wait) || 10 })}
          </p>
        ) : null}
        {sent ? <PasteSignInLink /> : null}
        {google !== "hidden" && !sent ? (
          <>
            {google === "button" ? (
              <form
                action={async () => {
                  "use server";
                  await signIn("google", { redirectTo: target });
                }}
              >
                <button className={googleClass}>{t.signin.google}</button>
              </form>
            ) : (
              <a
                href={new URL(
                  `/signin?next=${encodeURIComponent(target)}`,
                  env.AUTH_URL,
                ).toString()}
                className={googleClass}
              >
                {t.signin.google}
              </a>
            )}
            <p className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
              {t.signin.orEmail}
            </p>
          </>
        ) : null}
        <form
          action={async (fd) => {
            "use server";
            const email = String(fd.get("email") ?? "")
              .trim()
              .toLowerCase();
            // Chặn spam link đăng nhập: giới hạn theo email và theo IP.
            const ip = clientIp(await headers());
            for (const [key, rules] of [
              [`signin:email:${email}`, SIGNIN_EMAIL],
              [`signin:ip:${ip}`, SIGNIN_IP],
            ] as const) {
              const r = take(key, rules);
              if (!r.ok) {
                const q = new URLSearchParams({ wait: String(Math.ceil(r.retryAfter / 60)) });
                if (next) q.set("next", next);
                redirect(`/signin?${q}`);
              }
            }
            await signIn("nodemailer", { email, redirectTo: target });
          }}
          className="flex flex-col gap-3"
        >
          <input
            name="email"
            type="email"
            required
            placeholder={t.signin.emailPlaceholder}
            aria-label={t.signin.email}
            className="rounded-lg border border-line bg-surface px-3 py-3 text-base"
          />
          <button className="btn-primary rounded-lg px-3 py-3 font-semibold text-white hover:opacity-90">
            {t.signin.sendLink}
          </button>
        </form>
        <a
          href="/convert"
          className="tap text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          {t.signin.convertNoLogin}
        </a>
        <LanguagePicker current={locale} label={t.signin.language} />
      </div>
    </main>
  );
}
